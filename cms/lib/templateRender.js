// templateRender.js — render a template's blocks to a self-contained HTML doc
// using project CSS. Used by both the iframe sandbox endpoint and the Puppeteer thumb.

const SITE_CSS = [
  "/assets/main-TS7Elbo6.css",
  "/assets/reset-KCuTjGmm.css",
  "/assets/content-pages-DvpS8rSE.css",
  "/assets/pmi-overrides.css",
];

function escapeHtml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}

// Ensure image paths are absolute (start with /) so they resolve correctly
// regardless of the rendering URL (e.g. /api/templates/:id/render).
function absImagePath(src) {
  if (!src || typeof src !== "string") return "";
  src = src.trim();
  if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("//") || src.startsWith("data:")) return src;
  if (!src.startsWith("/")) return "/" + src;
  return src;
}

function renderHero(b) {
  return `
    <section class="pmi-hero" style="background-image: url('${escapeHtml(absImagePath(b.bgImage))}');">
      <div class="pmi-hero-overlay" style="opacity:${Number(b.overlay) || 0.45}"></div>
      <div class="pmi-hero-inner">
        <h1>${escapeHtml(b.heading)}</h1>
        ${b.subheading ? `<p>${escapeHtml(b.subheading)}</p>` : ""}
        ${b.ctaLabel ? `<a class="pmi-button pmi-button-primary" href="${escapeHtml(b.ctaHref || "#")}">${escapeHtml(b.ctaLabel)}</a>` : ""}
      </div>
    </section>`;
}

function renderCards(b) {
  const cols = Math.min(4, Math.max(2, b.columns || 3));
  const items = (b.items || []).map((it) => `
    <div class="pmi-card pmi-col" style="flex:1 1 ${100 / cols - 2}%">
      ${it.icon ? `<i class="fa ${escapeHtml(it.icon)}"></i>` : ""}
      <h3>${escapeHtml(it.title)}</h3>
      <p>${escapeHtml(it.text)}</p>
    </div>`).join("");
  return `
    <section class="pmi-section pmi-cards">
      ${b.heading ? `<h2>${escapeHtml(b.heading)}</h2>` : ""}
      <div class="pmi-cards-row" style="display:flex;gap:16px;flex-wrap:wrap;">${items}</div>
    </section>`;
}

function renderTextImage(b) {
  const left = b.imagePosition === "left";
  const img = `<img src="${escapeHtml(absImagePath(b.image))}" alt="${escapeHtml(b.imageAlt || "")}" style="max-width:100%">`;
  const text = `
    <div>
      <h2>${escapeHtml(b.heading)}</h2>
      ${(b.body || "").split(/\n\n+/).map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
      ${b.ctaLabel ? `<a class="pmi-button pmi-button-primary" href="${escapeHtml(b.ctaHref || "#")}">${escapeHtml(b.ctaLabel)}</a>` : ""}
    </div>`;
  return `
    <section class="pmi-section pmi-text-image" style="display:flex;gap:24px;align-items:center;">
      ${left ? img + text : text + img}
    </section>`;
}

function renderTable(b) {
  const headers = (b.headers || []).map((h) => `<th>${escapeHtml(h)}</th>`).join("");
  const rows = (b.rows || []).map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`).join("");
  return `
    <section class="pmi-section pmi-table">
      ${b.heading ? `<h2>${escapeHtml(b.heading)}</h2>` : ""}
      ${b.caption ? `<p>${escapeHtml(b.caption)}</p>` : ""}
      <table><thead><tr>${headers}</tr></thead><tbody>${rows}</tbody></table>
    </section>`;
}

function renderTestimonial(b) {
  const items = (b.items || []).map((it) => `
    <blockquote class="pmi-testimonial">
      <p>“${escapeHtml(it.quote)}”</p>
      <footer><strong>${escapeHtml(it.author)}</strong>${it.role ? ` — ${escapeHtml(it.role)}` : ""}</footer>
    </blockquote>`).join("");
  return `
    <section class="pmi-section pmi-testimonials">
      ${b.heading ? `<h2>${escapeHtml(b.heading)}</h2>` : ""}
      ${items}
    </section>`;
}

function renderCta(b) {
  return `
    <section class="pmi-section pmi-cta" style="background:${escapeHtml(b.bgColor || "var(--pmi-dark)")};color:#fff;">
      <h2>${escapeHtml(b.heading)}</h2>
      ${b.subheading ? `<p>${escapeHtml(b.subheading)}</p>` : ""}
      <div>
        ${b.primaryLabel ? `<a class="pmi-button pmi-button-primary" href="${escapeHtml(b.primaryHref || "#")}">${escapeHtml(b.primaryLabel)}</a>` : ""}
        ${b.secondaryLabel ? `<a class="pmi-button pmi-button-secondary" href="${escapeHtml(b.secondaryHref || "#")}">${escapeHtml(b.secondaryLabel)}</a>` : ""}
      </div>
    </section>`;
}

function renderGdlrWrapper(b) {
  return `
    <section class="pmi-section ${escapeHtml(b.wrapperClass || "")}" ${b.wrapperId ? `id="${escapeHtml(b.wrapperId)}"` : ""}>
      ${b.heading ? `<h2>${escapeHtml(b.heading)}</h2>` : ""}
      ${b.rawHTML || ""}
    </section>`;
}

const RENDERERS = {
  hero: renderHero,
  cards: renderCards,
  textImage: renderTextImage,
  table: renderTable,
  testimonial: renderTestimonial,
  cta: renderCta,
  "gdlr-wrapper": renderGdlrWrapper,
};

function renderBlock(block) {
  const fn = RENDERERS[block.type] || renderGdlrWrapper;
  try {
    return fn(block);
  } catch (err) {
    return `<section class="pmi-section pmi-render-error"><pre>${escapeHtml(err.message)}</pre></section>`;
  }
}

function renderBlocks(blocks) {
  return (blocks || []).map(renderBlock).join("\n");
}

function renderSandboxDocument({ template, basePath = "", injectScript = "" } = {}) {
  const cssLinks = SITE_CSS.map((p) => `<link rel="stylesheet" href="${basePath}${p}">`).join("\n");
  const fa = `<link rel="stylesheet" href="https://maxcdn.bootstrapcdn.com/font-awesome/4.7.0/css/font-awesome.min.css">`;
  const body = renderBlocks(template.blocks || []);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>${escapeHtml(template.name || template.id || "Template preview")}</title>
  ${cssLinks}
  ${fa}
  <style>
    body { margin: 0; font-family: var(--pmi-font-family, system-ui, sans-serif); color: var(--pmi-text-dark, #111); }
    .pmi-section { padding: 24px; }
    .pmi-hero { min-height: 320px; background-size: cover; background-position: center; position: relative; color: #fff; padding: 64px 32px; }
    .pmi-hero-overlay { position: absolute; inset: 0; background: #000; }
    .pmi-hero-inner { position: relative; }
    .pmi-button { display: inline-block; padding: 10px 18px; background: var(--pmi-blue, #3a50d9); color: #fff; text-decoration: none; border-radius: 4px; }
    .pmi-button-secondary { background: rgba(255,255,255,0.1); }
    .pmi-card { background: #fff; padding: 16px; border: 1px solid rgba(0,0,0,0.06); border-radius: 6px; }
    .pmi-cta { padding: 48px 32px; text-align: center; }
    .pmi-testimonial { border-left: 3px solid var(--pmi-blue, #3a50d9); padding-left: 16px; margin: 16px 0; }
  </style>
</head>
<body>
  ${body}
  ${injectScript ? `<script>${injectScript}</script>` : ""}
</body>
</html>`;
}

module.exports = {
  renderBlock,
  renderBlocks,
  renderSandboxDocument,
  RENDERERS,
  SITE_CSS,
};
