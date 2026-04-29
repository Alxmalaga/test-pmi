// seo-panel.js — SEO meta fields + social share preview.
// Integrates as a third tab in page-editor.js: Fields | Blocks | SEO

import { el } from "../ui.js";

const TWITTER_BLUE = "#1da1f2";

/**
 * Render the SEO panel inside a container.
 * @param {HTMLElement} container
 * @param {Object}      state   — the page JSON state object (mutated in place)
 * @param {Function}    onChange — called after any mutation
 */
export function renderSEOPanel(container, state, onChange) {
  container.innerHTML = "";

  // ── SEO state (nested under state.seo) ──────────────────────────────────
  if (!state.seo) state.seo = {};
  const seo = state.seo;

  // Helper: get with fallback to root state field
  const get = (key, fallback = "") => seo[key] !== undefined ? seo[key] : (state[key] || fallback);
  const set = (key, val) => { seo[key] = val; onChange(); };

  // ── Heading ──────────────────────────────────────────────────────────────
  container.appendChild(el("h2", { class: "cms-h2", style: "margin-top:0;" }, [
    el("i", { class: "fa fa-search" }), " SEO & Social"
  ]));
  container.appendChild(el("p", { class: "cms-note" }, "These fields populate <meta> tags and social share cards. Leave blank to inherit from page title/description."));

  // ── Basic SEO ────────────────────────────────────────────────────────────
  const basicCard = el("div", { class: "cms-card", style: "margin-bottom:1rem;" });
  basicCard.appendChild(el("div", { class: "cms-h2", style: "font-size:1rem;margin:0 0 .75rem;" }, "Basic SEO"));

  const metaTitle = addField(basicCard, "Meta Title", get("metaTitle", state.title || ""), (v) => {
    set("metaTitle", v);
    updatePreviews();
  }, "text", 60, "Shown in browser tab and Google results — 50-60 chars ideal");

  const metaDesc = addField(basicCard, "Meta Description", get("metaDescription", state.description || ""), (v) => {
    set("metaDescription", v);
    updatePreviews();
  }, "textarea", 160, "Google snippet — 140-160 chars ideal");

  addField(basicCard, "Canonical URL", get("canonical", ""), (v) => set("canonical", v), "text", 0, "Leave blank to auto-generate from slug");
  addField(basicCard, "Robots", get("robots", "index, follow"), (v) => set("robots", v), "text", 0, "e.g. index, follow / noindex / nofollow");

  container.appendChild(basicCard);

  // ── Open Graph ───────────────────────────────────────────────────────────
  const ogCard = el("div", { class: "cms-card", style: "margin-bottom:1rem;" });
  ogCard.appendChild(el("div", { class: "cms-h2", style: "font-size:1rem;margin:0 0 .75rem;" }, [
    el("i", { class: "fa fa-share-alt" }), " Open Graph (Facebook / LinkedIn)"
  ]));

  const ogTitle = addField(ogCard, "og:title", get("ogTitle", state.title || ""), (v) => {
    set("ogTitle", v);
    updatePreviews();
  }, "text", 90);

  const ogDesc = addField(ogCard, "og:description", get("ogDescription", state.description || ""), (v) => {
    set("ogDescription", v);
    updatePreviews();
  }, "textarea", 200);

  const ogImage = addImageField(ogCard, "og:image (1200×630)", get("ogImage", state.heroBg || ""), (v) => {
    set("ogImage", v);
    updatePreviews();
  });

  addField(ogCard, "og:type", get("ogType", "website"), (v) => set("ogType", v), "select", 0, "", ["website", "article", "product"]);

  container.appendChild(ogCard);

  // ── Twitter Card ─────────────────────────────────────────────────────────
  const twCard = el("div", { class: "cms-card", style: "margin-bottom:1rem;" });
  twCard.appendChild(el("div", { class: "cms-h2", style: "font-size:1rem;margin:0 0 .75rem;" }, [
    el("i", { class: "fa fa-twitter" }), " Twitter / X Card"
  ]));

  const twTitle = addField(twCard, "twitter:title", get("twitterTitle", state.title || ""), (v) => {
    set("twitterTitle", v);
    updatePreviews();
  }, "text", 70);

  const twDesc = addField(twCard, "twitter:description", get("twitterDescription", state.description || ""), (v) => {
    set("twitterDescription", v);
    updatePreviews();
  }, "textarea", 200);

  addField(twCard, "twitter:card type", get("twitterCard", "summary_large_image"), (v) => set("twitterCard", v), "select", 0, "", ["summary_large_image", "summary"]);

  container.appendChild(twCard);

  // ── Live previews ─────────────────────────────────────────────────────────
  const previewCard = el("div", { class: "cms-card" });
  previewCard.appendChild(el("div", { class: "cms-h2", style: "font-size:1rem;margin:0 0 1rem;" }, "Live Previews"));

  // Google snippet
  const googleWrap = el("div", { class: "seo-preview-google" });
  const gTitle = el("div", { class: "seo-google-title" }, get("metaTitle", state.title || "Your page title"));
  const gUrl   = el("div", { class: "seo-google-url" }, "https://pmi-investment.com/" + (state.slug || "page") + "/");
  const gDesc  = el("div", { class: "seo-google-desc" }, get("metaDescription", state.description || "Page description goes here."));
  googleWrap.appendChild(el("div", { style: "font-size:.75rem;color:#70757a;margin-bottom:.35rem;" }, "Google Search Result"));
  googleWrap.appendChild(gTitle);
  googleWrap.appendChild(gUrl);
  googleWrap.appendChild(gDesc);
  previewCard.appendChild(googleWrap);

  // OG / LinkedIn card
  const ogPreview = el("div", { class: "seo-preview-og" });
  const ogImg = el("div", { class: "seo-og-image" });
  if (get("ogImage", state.heroBg)) {
    ogImg.style.backgroundImage = `url(${get("ogImage", state.heroBg)})`;
  }
  const ogBody = el("div", { class: "seo-og-body" }, [
    el("div", { class: "seo-og-site" }, "pmi-investment.com"),
    el("div", { class: "seo-og-title", id: "seo-og-title" }, get("ogTitle", state.title || "Page Title")),
    el("div", { class: "seo-og-desc", id: "seo-og-desc" }, get("ogDescription", state.description || "")),
  ]);
  ogPreview.appendChild(el("div", { style: "font-size:.75rem;color:#6b7280;margin-bottom:.35rem;" }, "Facebook / LinkedIn Card"));
  ogPreview.appendChild(ogImg);
  ogPreview.appendChild(ogBody);
  previewCard.appendChild(ogPreview);

  // Twitter card
  const twPreview = el("div", { class: "seo-preview-twitter" });
  const twImg = el("div", { class: "seo-tw-image" });
  if (get("ogImage", state.heroBg)) {
    twImg.style.backgroundImage = `url(${get("ogImage", state.heroBg)})`;
  }
  const twBody = el("div", { class: "seo-tw-body" }, [
    el("div", { class: "seo-tw-title", id: "seo-tw-title" }, get("twitterTitle", state.title || "Page Title")),
    el("div", { class: "seo-tw-desc", id: "seo-tw-desc" }, get("twitterDescription", state.description || "")),
    el("div", { class: "seo-tw-site" }, "pmi-investment.com"),
  ]);
  twPreview.appendChild(el("div", { style: "font-size:.75rem;color:#6b7280;margin-bottom:.35rem;" }, "Twitter / X Card"));
  twPreview.appendChild(twImg);
  twPreview.appendChild(twBody);
  previewCard.appendChild(twPreview);

  container.appendChild(previewCard);

  // ── Generated meta tags ───────────────────────────────────────────────────
  const tagsCard = el("div", { class: "cms-card", style: "margin-top:1rem;" });
  tagsCard.appendChild(el("div", { class: "cms-h2", style: "font-size:1rem;margin:0 0 .75rem;" }, "Generated <head> tags"));
  const tagsOutput = el("textarea", {
    style: "width:100%;min-height:10rem;font-family:ui-monospace,monospace;font-size:.75rem;background:#0f172a;color:#e2e8f0;border:none;border-radius:6px;padding:.75rem;resize:vertical;",
    readonly: "readonly",
  });
  tagsCard.appendChild(tagsOutput);
  tagsCard.appendChild(el("button", { class: "cms-btn", style: "margin-top:.5rem;", onclick: () => {
    navigator.clipboard.writeText(tagsOutput.value);
    const btn = tagsCard.querySelector("button");
    btn.innerHTML = '<i class="fa fa-check"></i> Copied!';
    setTimeout(() => { btn.innerHTML = '<i class="fa fa-copy"></i> Copy tags'; }, 1500);
  }}, [el("i", { class: "fa fa-copy" }), " Copy tags"]));
  container.appendChild(tagsCard);

  // Initial render of generated tags
  updatePreviews();

  // ── Live update function ──────────────────────────────────────────────────
  function updatePreviews() {
    const mt = seo.metaTitle || state.title || "";
    const md = seo.metaDescription || state.description || "";
    const ot = seo.ogTitle || state.title || "";
    const od = seo.ogDescription || state.description || "";
    const tt = seo.twitterTitle || state.title || "";
    const td = seo.twitterDescription || state.description || "";
    const img = seo.ogImage || state.heroBg || "";
    const slug = state.slug || "page";

    // Update Google preview
    gTitle.textContent = mt || "Your page title";
    gDesc.textContent  = md || "Page description goes here.";

    // Update OG preview
    document.getElementById("seo-og-title").textContent = ot || "Page Title";
    document.getElementById("seo-og-desc").textContent  = od;
    if (img) {
      ogImg.style.backgroundImage = `url(${img})`;
      twImg.style.backgroundImage = `url(${img})`;
    }

    // Update Twitter preview
    document.getElementById("seo-tw-title").textContent = tt || "Page Title";
    document.getElementById("seo-tw-desc").textContent  = td;

    // Generate meta tags
    const tags = [
      `<title>${esc(mt || state.title || "")}</title>`,
      `<meta name="description" content="${esc(md)}">`,
      seo.robots ? `<meta name="robots" content="${esc(seo.robots)}">` : "",
      seo.canonical ? `<link rel="canonical" href="${esc(seo.canonical)}">` : `<link rel="canonical" href="https://pmi-investment.com/${slug}/">`,
      "",
      `<!-- Open Graph -->`,
      `<meta property="og:title" content="${esc(ot || state.title || "")}">`,
      `<meta property="og:description" content="${esc(od)}">`,
      `<meta property="og:type" content="${esc(seo.ogType || "website")}">`,
      `<meta property="og:url" content="https://pmi-investment.com/${slug}/">`,
      img ? `<meta property="og:image" content="${esc(img)}">` : "",
      `<meta property="og:site_name" content="PMI Investment">`,
      "",
      `<!-- Twitter Card -->`,
      `<meta name="twitter:card" content="${esc(seo.twitterCard || "summary_large_image")}">`,
      `<meta name="twitter:title" content="${esc(tt || state.title || "")}">`,
      `<meta name="twitter:description" content="${esc(td)}">`,
      img ? `<meta name="twitter:image" content="${esc(img)}">` : "",
    ].filter(t => t !== "").join("\n");

    tagsOutput.value = tags;
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function addField(parent, label, value, onChange, type = "text", maxLen = 0, hint = "", options = []) {
  const wrap = el("div", { class: "cms-field" });
  const labelEl = el("label", {});

  const labelText = document.createTextNode(label);
  labelEl.appendChild(labelText);

  if (maxLen) {
    const counter = el("span", { class: "seo-char-count", id: "cc-" + label.replace(/\W/g, "") },
      value.length + "/" + maxLen);
    labelEl.appendChild(counter);
  }
  wrap.appendChild(labelEl);

  if (type === "textarea") {
    const ta = el("textarea", { oninput: (e) => {
      onChange(e.target.value);
      if (maxLen) {
        const cc = document.getElementById("cc-" + label.replace(/\W/g, ""));
        if (cc) {
          cc.textContent = e.target.value.length + "/" + maxLen;
          cc.style.color = e.target.value.length > maxLen ? "#dc2626" : "#6b7280";
        }
      }
    }}, value);
    ta.style.minHeight = "3.5rem";
    wrap.appendChild(ta);
  } else if (type === "select") {
    const sel = el("select", { onchange: (e) => onChange(e.target.value) },
      options.map(o => el("option", { value: o, ...(o === value ? { selected: "selected" } : {}) }, o))
    );
    wrap.appendChild(sel);
  } else {
    wrap.appendChild(el("input", { type: "text", value, oninput: (e) => {
      onChange(e.target.value);
      if (maxLen) {
        const cc = document.getElementById("cc-" + label.replace(/\W/g, ""));
        if (cc) {
          cc.textContent = e.target.value.length + "/" + maxLen;
          cc.style.color = e.target.value.length > maxLen ? "#dc2626" : "#6b7280";
        }
      }
    }}));
  }

  if (hint) wrap.appendChild(el("div", { class: "cms-field-hint" }, hint));
  parent.appendChild(wrap);
  return wrap;
}

function addImageField(parent, label, value, onChange) {
  const wrap = el("div", { class: "cms-field" });
  wrap.appendChild(el("label", {}, label));
  const preview = el("img", {
    src: value || "",
    alt: "",
    style: "width:100%;height:80px;object-fit:cover;border-radius:6px;border:1px solid #e5e7eb;margin-bottom:.35rem;background:#f3f4f6;display:block;",
    onerror: (e) => (e.target.style.opacity = "0"),
  });
  wrap.appendChild(preview);
  wrap.appendChild(el("input", {
    type: "text",
    value,
    placeholder: "/images/web/header/...",
    oninput: (e) => {
      preview.src = e.target.value;
      preview.style.opacity = "1";
      onChange(e.target.value);
    },
  }));
  wrap.appendChild(el("div", { class: "cms-field-hint" }, "Recommended: 1200×630px — used for Facebook, LinkedIn, Twitter sharing"));
  parent.appendChild(wrap);
  return wrap;
}

function esc(str) {
  return String(str || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
