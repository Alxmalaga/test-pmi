// sanitizer/index.js — orchestrator. Pure (no I/O) when assetResolver is null.
// Pass an assetResolver instance to materialize assets to disk; otherwise the
// manifest is returned raw and the asset URLs in the AST are left untouched.

const { parse } = require("./parse");
const { classMap } = require("./classMap");
const { cssDistill, serializeCss } = require("./cssDistill");
const { assetExtract } = require("./assetExtract");
const { jsStrip } = require("./jsStrip");
const { blockInfer } = require("./blockInfer");
const { buildReport } = require("./report");

async function sanitize({ html, css = "", assetResolver = null, sourceUrl = "" }) {
  const parsed = parse({ html, css });
  const cm = classMap(parsed);
  const distill = cssDistill({ root: parsed.root, cssRules: parsed.cssRules, classMap: cm.classMap });
  const extract = assetExtract({ root: parsed.root, cssRules: distill.kept });

  let assetResults = { manifest: extract.manifest, failures: [], rewrites: [] };
  if (assetResolver) {
    assetResults = await materializeAssets(parsed, extract.manifest, assetResolver, sourceUrl);
  }

  const js = jsStrip({ inlineJs: parsed.inlineJs });
  const infer = blockInfer({ root: parsed.root }, { html: parsed.root.outerHTML });

  const cleanedHtml = parsed.root.outerHTML;
  const cleanedCss = serializeCss(distill.kept);

  const report = buildReport({
    renames: cm.renames,
    distill,
    assets: assetResults,
    js,
    infer,
  });

  return {
    block: infer.block,
    matched: infer.matched,
    cleanedHtml,
    cleanedCss,
    assets: assetResults,
    report,
    classMap: cm.classMap,
    inlineJsDropped: js.dropped,
  };
}

async function materializeAssets(parsed, manifest, resolver, sourceUrl) {
  const failures = [];
  const rewrites = [];
  const urlMap = new Map();

  for (const item of manifest) {
    try {
      const localPath = await resolver.resolve(item.url, { kind: item.kind, sourceUrl });
      if (localPath) urlMap.set(item.url, localPath);
    } catch (err) {
      failures.push({ url: item.url, reason: err.message || String(err) });
    }
  }

  const selfAndDescendants = (sel) => {
    const out = [];
    if (parsed.root.matches && parsed.root.matches(sel)) out.push(parsed.root);
    if (parsed.root.querySelectorAll) out.push(...parsed.root.querySelectorAll(sel));
    return out;
  };

  if (parsed.root.querySelectorAll) {
    selfAndDescendants("img[src]").forEach((el) => {
      const src = el.getAttribute("src");
      if (urlMap.has(src)) { el.setAttribute("src", urlMap.get(src)); rewrites.push({ from: src, to: urlMap.get(src) }); }
    });
    selfAndDescendants("[style]").forEach((el) => {
      let style = el.getAttribute("style") || "";
      for (const [from, to] of urlMap) {
        if (style.includes(from)) {
          style = style.split(from).join(to);
          rewrites.push({ from, to });
        }
      }
      el.setAttribute("style", style);
    });
    selfAndDescendants("img[srcset], source[srcset]").forEach((el) => {
      let srcset = el.getAttribute("srcset") || "";
      for (const [from, to] of urlMap) {
        if (srcset.includes(from)) {
          srcset = srcset.split(from).join(to);
          rewrites.push({ from, to });
        }
      }
      el.setAttribute("srcset", srcset);
    });
  }

  return { manifest: manifest.map((m) => ({ ...m, localPath: urlMap.get(m.url) || null })), failures, rewrites };
}

module.exports = { sanitize };
