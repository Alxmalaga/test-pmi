// assetExtract.js — pure: walk AST + CSS rules, return manifest of asset URLs.
// Manifest entries: { url, kind, source } where kind is "image" | "font" | "video" | "other".

const URL_IN_CSS = /url\(\s*(['"]?)([^'")\s]+)\1\s*\)/g;
const FONT_FACE_RULE_PROP = "font-family";

function isFontFile(url) {
  return /\.(woff2?|ttf|otf|eot)(\?.*)?$/i.test(url);
}

function isImageFile(url) {
  return /\.(png|jpe?g|gif|webp|avif|svg|bmp)(\?.*)?$/i.test(url);
}

function isVideoFile(url) {
  return /\.(mp4|webm|ogv|mov)(\?.*)?$/i.test(url);
}

function classifyUrl(url) {
  if (isFontFile(url)) return "font";
  if (isImageFile(url)) return "image";
  if (isVideoFile(url)) return "video";
  return "other";
}

function assetExtract({ root, cssRules }) {
  const manifest = [];
  const seen = new Set();
  const push = (url, kind, source) => {
    if (!url || url.startsWith("data:")) return;
    const key = `${kind}|${url}`;
    if (seen.has(key)) return;
    seen.add(key);
    manifest.push({ url, kind, source });
  };

  // Helper that includes root itself plus its descendants matching a selector.
  const selfAndDescendants = (sel) => {
    const out = [];
    if (root.matches && root.matches(sel)) out.push(root);
    if (root.querySelectorAll) out.push(...root.querySelectorAll(sel));
    return out;
  };

  if (root.querySelectorAll) {
    selfAndDescendants("img[src]").forEach((el) => push(el.getAttribute("src"), "image", { tag: "img", attr: "src" }));
    selfAndDescendants("img[srcset]").forEach((el) => {
      const srcset = el.getAttribute("srcset") || "";
      srcset.split(",").map((p) => p.trim().split(/\s+/)[0]).filter(Boolean).forEach((u) => {
        push(u, "image", { tag: "img", attr: "srcset" });
      });
    });
    selfAndDescendants("source[src], source[srcset]").forEach((el) => {
      if (el.hasAttribute("src")) push(el.getAttribute("src"), classifyUrl(el.getAttribute("src")), { tag: "source", attr: "src" });
      if (el.hasAttribute("srcset")) {
        const srcset = el.getAttribute("srcset") || "";
        srcset.split(",").map((p) => p.trim().split(/\s+/)[0]).filter(Boolean).forEach((u) => {
          push(u, "image", { tag: "source", attr: "srcset" });
        });
      }
    });
    selfAndDescendants("video[poster]").forEach((el) => push(el.getAttribute("poster"), "image", { tag: "video", attr: "poster" }));
    selfAndDescendants("[style]").forEach((el) => {
      const style = el.getAttribute("style") || "";
      let m;
      while ((m = URL_IN_CSS.exec(style))) {
        push(m[2], classifyUrl(m[2]), { tag: el.tagName.toLowerCase(), attr: "style" });
      }
      URL_IN_CSS.lastIndex = 0;
    });
  }

  // CSS rules: any url(...) and @font-face declarations.
  for (const rule of cssRules || []) {
    if (rule.declarations) {
      for (const d of rule.declarations) {
        let m;
        while ((m = URL_IN_CSS.exec(d.value))) {
          push(m[2], classifyUrl(m[2]), { selector: rule.selector, prop: d.prop });
        }
        URL_IN_CSS.lastIndex = 0;
      }
    }
    if (rule.at && rule.at.startsWith("@font-face") && rule.body) {
      let m;
      while ((m = URL_IN_CSS.exec(rule.body))) {
        push(m[2], classifyUrl(m[2]) === "other" ? "font" : classifyUrl(m[2]), { selector: "@font-face" });
      }
      URL_IN_CSS.lastIndex = 0;
    }
  }

  return { manifest };
}

module.exports = { assetExtract, classifyUrl, isFontFile, isImageFile };
