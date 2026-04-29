// report.js — pure: combine pipeline pass outputs into a transformation log.
// Entry shape: { level: "info" | "warn" | "error", category, message, detail? }

function buildReport({ renames, distill, assets, js, infer }) {
  const entries = [];

  for (const r of renames || []) {
    entries.push({
      level: "info",
      category: "class-rename",
      message: `Renamed .${r.from} -> .${r.to}`,
      detail: { reason: r.reason },
    });
  }

  for (const m of (distill && distill.mappings) || []) {
    entries.push({
      level: "info",
      category: "css-map",
      message: `${m.prop}: ${m.from} -> ${m.to}`,
      detail: { kind: m.kind },
    });
  }

  for (const sel of (distill && distill.dropped) || []) {
    entries.push({
      level: "info",
      category: "css-drop",
      message: `Dropped unused CSS rule: ${sel}`,
    });
  }

  for (const a of (assets && assets.manifest) || []) {
    entries.push({
      level: "info",
      category: "asset",
      message: `${a.kind} <- ${a.url}`,
      detail: a.source || null,
    });
  }

  for (const a of (assets && assets.failures) || []) {
    entries.push({
      level: "warn",
      category: "asset-fail",
      message: `Could not import asset: ${a.url}`,
      detail: { reason: a.reason },
    });
  }

  for (const d of (js && js.dropped) || []) {
    entries.push({
      level: d.recipe ? "info" : "warn",
      category: "js-strip",
      message: d.recipe
        ? `Dropped script (recipe: ${d.recipe}) -> ${d.replacement}`
        : `Dropped script — manual review needed`,
      detail: { excerpt: d.excerpt, src: d.src, inlineOn: d.inlineOn },
    });
  }

  if (infer) {
    entries.push({
      level: infer.matched ? "info" : "warn",
      category: "block-infer",
      message: infer.matched
        ? `Inferred block type: ${infer.kind}`
        : `No block type matched — falling back to gdlr-wrapper (raw HTML)`,
    });
  }

  const counts = entries.reduce((acc, e) => ((acc[e.level] = (acc[e.level] || 0) + 1), acc), {});
  return { entries, counts };
}

module.exports = { buildReport };
