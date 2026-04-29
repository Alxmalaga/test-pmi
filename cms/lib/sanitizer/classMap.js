// classMap.js — pure: AST in -> AST with classes rewritten to pmi- BEM
// Heuristic: if a class already has the pmi- prefix, leave it. Otherwise prefix.
// Common framework classes (gdlr-core-*, wp-*, elementor-*, fa-*, container, row, col-*) use a lookup.

const PRESERVE_PREFIXES = ["pmi-", "fa-"];
const PRESERVE_EXACT = new Set([
  "container", "row", "wrapper", "fa",
]);

const COL_PATTERN = /^col(-(xs|sm|md|lg|xl))?(-\d+)?$/;

const FRAMEWORK_RENAMES = {
  // gdlr-core
  "gdlr-core-pbf-wrapper": "pmi-section",
  "gdlr-core-pbf-wrapper-content": "pmi-section-inner",
  "gdlr-core-pbf-column": "pmi-col",
  "gdlr-core-pbf-column-content-margin": "pmi-col-inner",
  "gdlr-core-pbf-element": "pmi-element",
  "gdlr-core-title-item": "pmi-heading",
  "gdlr-core-text-box-item": "pmi-text",
  "gdlr-core-button-item": "pmi-button",
  "gdlr-core-image-item": "pmi-image",
  // elementor
  "elementor-section": "pmi-section",
  "elementor-container": "pmi-container",
  "elementor-column": "pmi-col",
  "elementor-widget": "pmi-element",
  "elementor-widget-heading": "pmi-heading",
  "elementor-widget-text-editor": "pmi-text",
  "elementor-widget-button": "pmi-button",
  "elementor-widget-image": "pmi-image",
  // wordpress
  "wp-block-group": "pmi-section",
  "wp-block-columns": "pmi-row",
  "wp-block-column": "pmi-col",
  "wp-block-button": "pmi-button",
  "wp-block-image": "pmi-image",
  "wp-block-heading": "pmi-heading",
  // bootstrap-ish
  "btn": "pmi-button",
  "btn-primary": "pmi-button-primary",
  "btn-secondary": "pmi-button-secondary",
  "card": "pmi-card",
  "card-body": "pmi-card-body",
  "card-title": "pmi-card-title",
  "card-text": "pmi-card-text",
};

function shouldPreserve(cls) {
  if (!cls) return true;
  if (PRESERVE_EXACT.has(cls)) return true;
  if (COL_PATTERN.test(cls)) return true;
  for (const p of PRESERVE_PREFIXES) {
    if (cls.startsWith(p)) return true;
  }
  return false;
}

function renameClass(cls, renames) {
  if (FRAMEWORK_RENAMES[cls]) {
    const out = FRAMEWORK_RENAMES[cls];
    if (out !== cls) renames.push({ from: cls, to: out, reason: "framework" });
    return out;
  }
  if (shouldPreserve(cls)) return cls;
  // Generic foreign class -> prepend pmi- prefix, preserving semantic suffix.
  const cleaned = cls
    .replace(/[^a-z0-9-]/gi, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  const out = `pmi-${cleaned || cls.toLowerCase()}`;
  if (out !== cls) renames.push({ from: cls, to: out, reason: "prefix" });
  return out;
}

function classMap({ doc, root }) {
  const renames = [];
  const seen = new Map();

  function processClassAttr(value) {
    return value
      .split(/\s+/)
      .filter(Boolean)
      .map((cls) => {
        if (seen.has(cls)) return seen.get(cls);
        const out = renameClass(cls, renames);
        seen.set(cls, out);
        return out;
      })
      .join(" ");
  }

  // Walk every element with a class attribute.
  const all = root.querySelectorAll ? root.querySelectorAll("[class]") : [];
  if (root.hasAttribute && root.hasAttribute("class")) {
    root.setAttribute("class", processClassAttr(root.getAttribute("class")));
  }
  all.forEach((el) => {
    el.setAttribute("class", processClassAttr(el.getAttribute("class")));
  });

  return { renames, classMap: Object.fromEntries(seen) };
}

module.exports = { classMap, renameClass, FRAMEWORK_RENAMES, shouldPreserve };
