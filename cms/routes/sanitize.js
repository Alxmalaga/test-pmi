// sanitize.js — POST /api/sanitize
// Body: { html, css?, sourceUrl?, materialize? }
// Runs the sanitizer pipeline; if materialize=true, copies referenced assets
// into /assets/images/imported/ via assetResolver.
//
// Response: { block, matched, cleanedHtml, cleanedCss, report, assets, classMap }

const express = require("express");
const path = require("path");
const { sanitize } = require("../lib/sanitizer");
const { makeAssetResolver } = require("../lib/assetResolver");

function mount(ctx) {
  const r = express.Router();
  const { rootDir } = ctx;

  r.post("/", async (req, res) => {
    const { html = "", css = "", sourceUrl = "", materialize = false } = req.body || {};
    if (!html.trim()) return res.status(400).json({ error: "html required" });

    let resolver = null;
    if (materialize) {
      resolver = makeAssetResolver({ rootDir, optimize: false });
    }

    try {
      const out = await sanitize({ html, css, sourceUrl, assetResolver: resolver });
      res.json({
        block: out.block,
        matched: out.matched,
        cleanedHtml: out.cleanedHtml,
        cleanedCss: out.cleanedCss,
        assets: out.assets,
        report: out.report,
        classMap: out.classMap,
        inlineJsDropped: out.inlineJsDropped,
      });
    } catch (err) {
      res.status(500).json({ error: err.message || "sanitize failed", stack: err.stack });
    }
  });

  return r;
}

module.exports = { mount };
