const express = require("express");
const fs = require("fs");
const path = require("path");
const { serialize } = require("../lib/contentStore");

function mount(ctx) {
  const r = express.Router();
  const { rootDir } = ctx;
  const previewRoot = path.join(rootDir, "cms-preview");

  r.post("/", (req, res) => {
    const { slug, next } = req.body || {};
    if (!slug || !next) return res.status(400).json({ error: "slug and next required" });
    const dir = path.join(previewRoot, slug);
    fs.mkdirSync(dir, { recursive: true });
    // Write data.json
    fs.writeFileSync(path.join(dir, "data.json"), serialize(next), "utf8");
    // Write index.html that references our shim
    const title = next.title || slug;
    const shell = `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>[PREVIEW] ${escHtml(title)}</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&family=Open+Sans:wght@400;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="https://maxcdn.bootstrapcdn.com/font-awesome/4.7.0/css/font-awesome.min.css"><link rel="stylesheet" crossorigin href="/assets/main-TS7Elbo6.css"><link rel="stylesheet" crossorigin href="/assets/reset-KCuTjGmm.css"><link rel="stylesheet" crossorigin href="/assets/content-pages-DvpS8rSE.css"><link rel="stylesheet" href="/assets/pmi-page-title.css"><link rel="stylesheet" href="/assets/pmi-overrides.css">
<script>
// Intercept the bundle's fetch for /content/<slug>.json and return our preview JSON.
(function(){
  const previewSlug = ${JSON.stringify(slug)};
  const origFetch = window.fetch.bind(window);
  window.fetch = function(url, init){
    if (typeof url === "string" && url === "/content/" + previewSlug + ".json") {
      return origFetch("./data.json", init);
    }
    return origFetch(url, init);
  };
})();
</script>
<script type="module" crossorigin src="/assets/main-Dl5LKzL3.js"></script>
</head><body class="pmi-body pmi-content-body pmi-hero-has-image pmi-preview-mode" data-content-page="${escHtml(slug)}">
<div style="position:fixed;top:0;left:0;right:0;background:#f59e0b;color:#111;font-family:system-ui;font-size:.85rem;text-align:center;padding:.5rem;z-index:9999;font-weight:600;">PREVIEW — pending changes, not saved</div>
<main class="pmi-main pmi-content-main" id="pmi-content-page" style="margin-top:2.5rem"></main>
</body></html>`;
    fs.writeFileSync(path.join(dir, "index.html"), shell, "utf8");
    res.json({ url: `/cms-preview/${slug}/index.html` });
  });

  return r;
}

function escHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}

module.exports = { mount };
