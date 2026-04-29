// sandbox-bridge.js — injected as a string into the rendered sandbox iframe.
// Runs inside the iframe; communicates with parent via postMessage.
//
// Messages out (to parent):
//   { type: "bridge-ready" }
//   { type: "hover", outline: { x, y, w, h }, info: { tag, classes, depCount } }
//   { type: "pick",  selection: { outerHTML, css, tag, classes, computedBg, assetUrls } }
//
// Messages in (from parent):
//   { type: "clear-hover" }   — remove outline
//
// This file is shipped to the iframe as a stringified IIFE (see render-sandbox route).
// Keep it dependency-free, framework-free, and ES2020-safe.

(function () {
  if (window.__pmiBridgeInstalled) return;
  window.__pmiBridgeInstalled = true;

  const PARENT = window.parent;
  const EXCLUDED = new Set(["HEADER", "FOOTER", "NAV", "HTML", "BODY", "SCRIPT", "STYLE", "LINK", "META"]);
  const MIN_AREA = 6000; // px² — ignore tiny inline elements

  // Floating outline overlay (one element, repositioned on hover).
  const overlay = document.createElement("div");
  overlay.id = "__pmi-bridge-outline";
  Object.assign(overlay.style, {
    position: "fixed", pointerEvents: "none", zIndex: "2147483647",
    border: "2px solid #3a50d9", background: "rgba(58,80,217,0.08)",
    transition: "all 80ms ease-out", display: "none",
  });
  const tooltip = document.createElement("div");
  tooltip.id = "__pmi-bridge-tooltip";
  Object.assign(tooltip.style, {
    position: "fixed", pointerEvents: "none", zIndex: "2147483647",
    background: "#0e2340", color: "#fff", padding: "4px 8px", borderRadius: "4px",
    fontFamily: "system-ui, sans-serif", fontSize: "11px", lineHeight: "1.4",
    boxShadow: "0 2px 8px rgba(0,0,0,0.3)", display: "none", maxWidth: "320px",
    whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
  });
  document.documentElement.appendChild(overlay);
  document.documentElement.appendChild(tooltip);

  let currentTarget = null;

  // Walk up to find the most useful "section-like" ancestor.
  function findCandidate(el) {
    let n = el;
    while (n && n !== document.body) {
      if (!n.tagName || EXCLUDED.has(n.tagName)) {
        n = n.parentElement;
        continue;
      }
      const rect = n.getBoundingClientRect();
      const area = rect.width * rect.height;
      const isSemantic = n.tagName === "SECTION" || n.tagName === "ARTICLE" || n.hasAttribute("data-block");
      if (isSemantic && area >= MIN_AREA) return n;
      if ((n.tagName === "DIV" || n.tagName === "MAIN") && area >= MIN_AREA * 4) return n;
      n = n.parentElement;
    }
    return null;
  }

  function describe(el) {
    const tag = el.tagName.toLowerCase();
    const classes = (el.className && typeof el.className === "string") ? el.className : "";
    const imgs = el.querySelectorAll("img").length;
    const links = el.querySelectorAll("a[href]").length;
    return { tag, classes, depCount: imgs + links };
  }

  function showOutline(el) {
    const r = el.getBoundingClientRect();
    Object.assign(overlay.style, {
      display: "block",
      left: r.left + "px", top: r.top + "px",
      width: r.width + "px", height: r.height + "px",
    });
    const info = describe(el);
    tooltip.textContent = `<${info.tag}> .${(info.classes || "").split(/\s+/).slice(0, 3).join(".")} · ${info.depCount} deps`;
    Object.assign(tooltip.style, {
      display: "block",
      left: Math.max(8, r.left) + "px",
      top: Math.max(8, r.top - 24) + "px",
    });
    PARENT.postMessage({
      type: "hover",
      outline: { x: r.left, y: r.top, w: r.width, h: r.height },
      info,
    }, "*");
  }

  function hideOutline() {
    overlay.style.display = "none";
    tooltip.style.display = "none";
    currentTarget = null;
  }

  document.addEventListener("mousemove", (e) => {
    const target = findCandidate(e.target);
    if (!target) { hideOutline(); return; }
    if (target !== currentTarget) {
      currentTarget = target;
      showOutline(target);
    }
  }, true);

  document.addEventListener("mouseleave", hideOutline, true);

  document.addEventListener("click", (e) => {
    if (!currentTarget) return;
    e.preventDefault();
    e.stopPropagation();

    const el = currentTarget;
    const cssText = collectCss(el);
    const assetUrls = collectAssets(el);
    const computed = window.getComputedStyle(el);
    const computedBg = computed.backgroundImage && computed.backgroundImage !== "none" ? computed.backgroundImage : "";

    PARENT.postMessage({
      type: "pick",
      selection: {
        outerHTML: el.outerHTML,
        css: cssText,
        tag: el.tagName.toLowerCase(),
        classes: typeof el.className === "string" ? el.className : "",
        computedBg,
        assetUrls,
      },
    }, "*");
  }, true);

  // Collect CSS rules whose selector matches anything inside `root`.
  function collectCss(root) {
    const out = [];
    const within = new Set([root, ...root.querySelectorAll("*")]);
    for (const sheet of document.styleSheets) {
      let rules;
      try { rules = sheet.cssRules || sheet.rules; } catch { continue; }
      if (!rules) continue;
      for (const rule of rules) {
        if (!rule.selectorText) continue;
        try {
          const matched = root.querySelectorAll(rule.selectorText);
          let hits = 0;
          for (const m of matched) if (within.has(m)) hits++;
          if (hits > 0 || (root.matches && root.matches(rule.selectorText))) {
            out.push(rule.cssText);
          }
        } catch {
          // invalid selector for querySelectorAll (e.g. ::before) — skip
        }
      }
    }
    return out.join("\n");
  }

  function collectAssets(root) {
    const urls = new Set();
    root.querySelectorAll("img[src]").forEach((i) => urls.add(i.getAttribute("src")));
    root.querySelectorAll("source[srcset], img[srcset]").forEach((i) => {
      (i.getAttribute("srcset") || "").split(",").forEach((p) => {
        const u = p.trim().split(/\s+/)[0];
        if (u) urls.add(u);
      });
    });
    root.querySelectorAll("[style]").forEach((el) => {
      const m = (el.getAttribute("style") || "").match(/url\(['"]?([^'")]+)['"]?\)/g) || [];
      m.forEach((u) => {
        const inner = u.match(/url\(['"]?([^'")]+)['"]?\)/);
        if (inner) urls.add(inner[1]);
      });
    });
    return [...urls];
  }

  window.addEventListener("message", (e) => {
    if (!e.data || e.data.type !== "clear-hover") return;
    hideOutline();
  });

  PARENT.postMessage({ type: "bridge-ready" }, "*");
})();
