// parse.js — pure: HTML string -> AST + extracted CSS rules + inline JS list
// Input is the outerHTML of a section plus optional CSS gathered from the source page.

const { JSDOM } = require("jsdom");

function parse({ html, css = "" }) {
  const dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`);
  const doc = dom.window.document;
  const root = doc.body.firstElementChild || doc.body;

  const inlineJs = [];
  doc.querySelectorAll("script").forEach((s) => {
    inlineJs.push({ src: s.getAttribute("src") || null, code: s.textContent || "" });
    s.remove();
  });

  doc.querySelectorAll("[onclick], [onmouseover], [onload], [onmouseenter], [onmouseleave]").forEach((el) => {
    for (const attr of Array.from(el.attributes)) {
      if (attr.name.startsWith("on")) {
        inlineJs.push({ src: null, code: `${attr.name}=${attr.value}`, inlineOn: el.tagName });
        el.removeAttribute(attr.name);
      }
    }
  });

  const cssRules = parseCss(css);

  return { dom, doc, root, cssRules, inlineJs };
}

// Tiny CSS rule parser — splits top-level rules into { selector, declarations[] }.
// Good enough for distill+rename; not a spec-compliant CSS parser.
function parseCss(css) {
  if (!css) return [];
  const rules = [];
  let i = 0;
  const n = css.length;
  while (i < n) {
    while (i < n && /\s/.test(css[i])) i++;
    if (i >= n) break;
    if (css.startsWith("/*", i)) {
      const end = css.indexOf("*/", i + 2);
      i = end === -1 ? n : end + 2;
      continue;
    }
    if (css[i] === "@") {
      const blockStart = css.indexOf("{", i);
      const semi = css.indexOf(";", i);
      if (blockStart === -1 || (semi !== -1 && semi < blockStart)) {
        const end = semi === -1 ? n : semi + 1;
        rules.push({ at: css.slice(i, end).trim(), selector: null, declarations: [] });
        i = end;
        continue;
      }
      const blockEnd = matchBrace(css, blockStart);
      rules.push({
        at: css.slice(i, blockStart).trim(),
        selector: null,
        body: css.slice(blockStart + 1, blockEnd),
        declarations: [],
      });
      i = blockEnd + 1;
      continue;
    }
    const blockStart = css.indexOf("{", i);
    if (blockStart === -1) break;
    const blockEnd = matchBrace(css, blockStart);
    if (blockEnd === -1) break;
    const selector = css.slice(i, blockStart).trim();
    const body = css.slice(blockStart + 1, blockEnd);
    rules.push({ selector, declarations: parseDeclarations(body) });
    i = blockEnd + 1;
  }
  return rules;
}

function matchBrace(s, open) {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === "{") depth++;
    else if (s[i] === "}" && --depth === 0) return i;
  }
  return -1;
}

function parseDeclarations(body) {
  return body
    .split(";")
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => {
      const idx = d.indexOf(":");
      if (idx === -1) return null;
      return { prop: d.slice(0, idx).trim(), value: d.slice(idx + 1).trim() };
    })
    .filter(Boolean);
}

module.exports = { parse, parseCss };
