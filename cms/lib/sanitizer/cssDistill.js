// cssDistill.js — pure: keep only CSS rules that match elements in the AST.
// Also maps known foreign values (colors, fonts) to PMI CSS variables.

const PMI_VARS = {
  colors: {
    "#3a50d9": "var(--pmi-blue)",
    "#3a8dff": "var(--pmi-blue)",
    "#0e2340": "var(--pmi-dark)",
    "rgba(10, 20, 40, 0.85)": "var(--pmi-dark)",
    "rgba(10,20,40,0.85)": "var(--pmi-dark)",
    "rgba(10, 20, 40, 0.98)": "var(--pmi-dark-solid)",
    "#111": "var(--pmi-text-dark)",
    "#111111": "var(--pmi-text-dark)",
    "#1a2744": "var(--pmi-nav-bg)",
    "#c8d4f0": "var(--pmi-nav-link-color)",
  },
  fontFamilies: [
    // Any foreign font-family declaration is replaced with the project family.
  ],
};

function selectorMatches(selector, root) {
  // Strip pseudo-classes/elements that JSDOM may not support.
  const cleaned = selector
    .replace(/::?[a-z-]+(\([^)]*\))?/g, "")
    .trim();
  if (!cleaned) return false;
  try {
    if (root.matches && root.matches(cleaned)) return true;
    if (root.querySelector && root.querySelector(cleaned)) return true;
  } catch {
    return false;
  }
  return false;
}

function mapValue(prop, value, mappings) {
  let out = value;
  for (const [from, to] of Object.entries(PMI_VARS.colors)) {
    if (out.toLowerCase().includes(from.toLowerCase())) {
      out = out.replace(new RegExp(escapeRegex(from), "gi"), to);
      mappings.push({ prop, from, to, kind: "color" });
    }
  }
  if (prop === "font-family" && !out.includes("var(--pmi-font-family)")) {
    mappings.push({ prop, from: out, to: "var(--pmi-font-family)", kind: "font" });
    out = "var(--pmi-font-family)";
  }
  return out;
}

function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function cssDistill({ root, cssRules, classMap }) {
  const mappings = [];
  const dropped = [];
  const kept = [];

  for (const rule of cssRules) {
    if (!rule.selector) {
      kept.push(rule);
      continue;
    }
    const newSelector = rewriteSelector(rule.selector, classMap);
    const matches = newSelector.split(",").some((s) => selectorMatches(s.trim(), root));
    if (!matches) {
      dropped.push(rule.selector);
      continue;
    }
    const newDecls = rule.declarations.map((d) => ({
      prop: d.prop,
      value: mapValue(d.prop, d.value, mappings),
    }));
    kept.push({ selector: newSelector, declarations: newDecls });
  }

  return { kept, dropped, mappings };
}

function rewriteSelector(selector, classMap) {
  if (!classMap) return selector;
  return selector.replace(/\.([a-zA-Z0-9_-]+)/g, (m, cls) => {
    return "." + (classMap[cls] || cls);
  });
}

function serializeCss(rules) {
  return rules
    .map((r) => {
      if (r.at && !r.selector) return r.body ? `${r.at} {${r.body}}` : `${r.at};`;
      const decls = r.declarations.map((d) => `${d.prop}: ${d.value};`).join(" ");
      return `${r.selector} { ${decls} }`;
    })
    .join("\n");
}

module.exports = { cssDistill, mapValue, serializeCss, rewriteSelector, PMI_VARS };
