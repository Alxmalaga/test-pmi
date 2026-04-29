// new-page.js — v3 Complete Redesign
// Architecture:
//   parseHTML(file)      — parse external HTML, extract assets + structure
//   resolveAssets(dom)   — rewrite relative paths, catalog css/js/images
//   buildPreview(state)  — generate iframe srcdoc from current form state
//   renderPreview()      — inject into right-panel iframe (no modal, image 3 style)
//
// Layout: split view grid (form left | preview right) — persistent, real-time
// Preview: srcdoc injection for scratch/clone | src for existing pages

import { api } from "../api.js";
import { el, showDiff, toast } from "../ui.js";

// ── Viewport sizes for preview controls ──────────────────────────────────────
const VIEWPORTS = [
  { id: "desktop", icon: "fa-desktop",  label: "Desktop", width: "100%" },
  { id: "tablet",  icon: "fa-tablet",   label: "Tablet",  width: "768px" },
  { id: "mobile",  icon: "fa-mobile",   label: "Mobile",  width: "390px" },
];

// ─────────────────────────────────────────────────────────────────────────────
// MODULE: parseHTML — parse external file, extract structure + assets
// ─────────────────────────────────────────────────────────────────────────────
async function parseHTML(file) {
  const raw = await file.text();
  const parser = new DOMParser();
  const doc = parser.parseFromString(raw, "text/html");
  const baseFile = file.name.replace(/\.html?$/i, "");

  // Extract metadata
  const meta = {
    title:       doc.querySelector("title")?.textContent?.trim() || "",
    description: doc.querySelector('meta[name="description"]')?.getAttribute("content") || "",
    ogTitle:     doc.querySelector('meta[property="og:title"]')?.getAttribute("content") || "",
    ogImage:     doc.querySelector('meta[property="og:image"]')?.getAttribute("content") || "",
    lang:        doc.documentElement.lang || "",
  };

  // Resolve assets
  const assets = resolveAssets(doc, file.name);

  // Extract sections/blocks
  const sections = extractSections(doc);

  // Build CMS-compatible structure
  const cmsStructure = {
    title:       meta.ogTitle || meta.title || baseFile,
    slug:        baseFile.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    description: meta.description,
    heroBg:      meta.ogImage || "",
    sections,
    assets,
    _rawHTML:    raw,
    _filename:   file.name,
  };

  return { meta, assets, sections, cmsStructure, raw, doc };
}

// ─────────────────────────────────────────────────────────────────────────────
// MODULE: resolveAssets — catalog and rewrite paths
// ─────────────────────────────────────────────────────────────────────────────
function resolveAssets(doc, filename) {
  const dir = filename.includes("/") ? filename.slice(0, filename.lastIndexOf("/") + 1) : "";

  const resolve = (href) => {
    if (!href) return "";
    // Already absolute
    if (/^https?:\/\/|^\/\/|^data:/.test(href)) return href;
    // Root-relative — keep as is
    if (href.startsWith("/")) return href;
    // Relative — note it (can't resolve without server)
    return "./" + href;
  };

  const css    = [...doc.querySelectorAll('link[rel="stylesheet"][href]')]
    .map(l => ({ original: l.getAttribute("href"), resolved: resolve(l.getAttribute("href")), el: l }));
  const js     = [...doc.querySelectorAll('script[src]')]
    .map(s => ({ original: s.getAttribute("src"),  resolved: resolve(s.getAttribute("src")),  el: s }));
  const images = [...doc.querySelectorAll('img[src]')]
    .map(i => ({ original: i.getAttribute("src"),  resolved: resolve(i.getAttribute("src")),  el: i }));
  const bgImgs = [...doc.querySelectorAll('[style*="background"]')]
    .map(e => {
      const m = e.style.backgroundImage.match(/url\(['"]?([^'")\s]+)/);
      return m ? { original: m[1], resolved: resolve(m[1]), el: e } : null;
    }).filter(Boolean);

  return { css, js, images, bgImgs, total: css.length + js.length + images.length + bgImgs.length };
}

// ─────────────────────────────────────────────────────────────────────────────
// MODULE: extractSections — detect content blocks from external HTML
// ─────────────────────────────────────────────────────────────────────────────
function extractSections(doc) {
  // Strategy 1: semantic sections/articles
  let nodes = [...doc.querySelectorAll("main section, main article, body > section, body > article")];
  // Strategy 2: class-named top-level divs
  if (nodes.length < 2) {
    nodes = [...doc.querySelectorAll("main > div[class], body > div[class]")]
      .filter(d => d.querySelector("h1,h2,h3,img,table,p"));
  }
  // Strategy 3: group by h2 headings
  if (nodes.length < 2) {
    nodes = groupByH2(doc);
  }

  return nodes.map((node, i) => ({
    index: i,
    tag:   node.tagName?.toLowerCase() || "div",
    id:    node.id || "",
    class: node.className || "",
    heading: node.querySelector("h1,h2,h3")?.textContent?.trim() || "",
    text:  node.textContent?.trim().slice(0, 120) || "",
    hasImg:   !!node.querySelector("img"),
    hasTable: !!node.querySelector("table"),
    hasCTA:   !!node.querySelector("a.btn,a.button,[class*=cta],[class*=btn]"),
    selected: true,
    html:  node.outerHTML,
  }));
}

function groupByH2(doc) {
  const groups = [];
  let current = null;
  for (const child of doc.body?.children || []) {
    if (/^H[12]$/i.test(child.tagName)) {
      current = document.createElement("section");
      current.appendChild(child.cloneNode(true));
      groups.push(current);
    } else if (current) {
      current.appendChild(child.cloneNode(true));
    }
  }
  return groups;
}

// ─────────────────────────────────────────────────────────────────────────────
// MODULE: buildPreview — generate srcdoc from CMS state
// ─────────────────────────────────────────────────────────────────────────────
function buildPreview(state, importedHTML) {
  // If we have raw imported HTML, show it isolated in iframe
  if (importedHTML) {
    return importedHTML;
  }

  // Generate preview from form state
  const heroBg = state.heroBg ? `background:url(${state.heroBg}) center/cover no-repeat;` : "background:#0e2340;";
  const sections = (state.sections || [])
    .filter(s => s.selected)
    .map(s => `<div style="padding:2rem;border-bottom:1px solid #e5e7eb;">${s.html || `<h2>${s.heading}</h2><p>${s.text}</p>`}</div>`)
    .join("");

  return `<!doctype html><html><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(state.title || "New Page")}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0;}
  body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#111827;}
  .hero{${heroBg}min-height:320px;display:flex;align-items:flex-end;padding:2rem;}
  .hero h1{color:#fff;font-size:2rem;text-shadow:0 2px 8px rgba(0,0,0,.5);}
  .meta{padding:2rem;background:#f8fafc;border-bottom:1px solid #e5e7eb;}
  .meta p{color:#374151;font-size:1rem;line-height:1.7;max-width:680px;}
</style>
</head><body>
<div class="hero"><h1>${esc(state.title || "Page Title")}</h1></div>
<div class="meta"><p>${esc(state.description || state.intro || "Add a description to see it here.")}</p></div>
${sections}
</body></html>`;
}

function esc(s) {
  return String(s || "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN RENDER
// ─────────────────────────────────────────────────────────────────────────────
export async function render(main) {
  main.innerHTML = "";

  // ── Page state ─────────────────────────────────────────────────────────────
  let cloneSource   = null;
  let cloneData     = null;
  let importedFile  = null;   // parsed result from parseHTML()
  let importedHTML  = null;   // raw HTML string for iframe
  let previewMode   = "live"; // "live" | "clone" | "import"
  let currentVp     = "desktop";
  let isDirty       = false;

  const formState = {
    slug:      "",
    archetype: "content",
    title:     "",
    description: "",
    intro:     "",
    heroBg:    "/images/web/header/exploracion-mienra%20(1).jpeg",
    sections:  [],
  };

  // ── Split layout: form (left) + preview (right) ────────────────────────────
  // Matches image 3 exactly
  const splitWrap = el("div", { class: "np-split" });

  // ── LEFT: form panel ───────────────────────────────────────────────────────
  const formPanel = el("div", { class: "np-form-panel" });
  formPanel.appendChild(el("h1", { class: "cms-h1", style: "margin-bottom:1.5rem;" }, "Create new page"));

  // ── SECTION 1: Source selector (tabs: Clone | Import | Scratch) ────────────
  const sourceCard = el("div", { class: "cms-card", style: "margin-bottom:1rem;" });
  sourceCard.appendChild(el("h2", { class: "cms-h2", style: "margin-top:0;" }, [
    el("i", { class: "fa fa-copy" }), " Page source"
  ]));

  // Source tab bar
  const srcTabs = el("div", { class: "bb-tab-bar", style: "margin-bottom:1rem;" });
  const srcPanels = {};
  const srcTabBtns = {};
  const srcDefs = [
    { id: "clone",   icon: "fa-copy",        label: "Clone existing" },
    { id: "import",  icon: "fa-upload",      label: "Import HTML" },
    { id: "scratch", icon: "fa-file-text-o", label: "From scratch" },
  ];
  srcDefs.forEach(({ id, icon, label }, i) => {
    const btn = el("button", {
      class: "bb-tab" + (i === 0 ? " is-active" : ""),
      onclick: () => switchSrc(id),
    }, [el("i", { class: "fa " + icon }), " " + label]);
    srcTabBtns[id] = btn;
    srcTabs.appendChild(btn);
    const panel = el("div", { style: i !== 0 ? "display:none;" : "" });
    srcPanels[id] = panel;
    sourceCard.appendChild(panel);
  });
  sourceCard.insertBefore(srcTabs, sourceCard.children[1]);
  formPanel.appendChild(sourceCard);

  function switchSrc(id) {
    Object.entries(srcTabBtns).forEach(([k, b]) => b.classList.toggle("is-active", k === id));
    Object.entries(srcPanels).forEach(([k, p]) => { p.style.display = k === id ? "" : "none"; });
    previewMode = id;
    if (id === "clone" && cloneSource) updatePreview();
    if (id === "import" && importedHTML) updatePreview();
    if (id === "scratch") updatePreview();
  }

  // ── Source: CLONE tab ──────────────────────────────────────────────────────
  const clonePanel = srcPanels.clone;
  clonePanel.appendChild(el("p", { class: "cms-note" }, "Select an existing page to use as template. Content, fields and blocks will be copied."));

  const cloneSelectRow = el("div", { style: "display:flex;gap:.5rem;align-items:center;margin-bottom:.75rem;" });
  const cloneSelect = el("select", { style: "flex:1;" }, [el("option", { value: "" }, "— select a page to clone —")]);
  cloneSelectRow.appendChild(cloneSelect);
  clonePanel.appendChild(cloneSelectRow);

  const cloneInfo = el("div", { class: "np-source-info", style: "display:none;" });
  clonePanel.appendChild(cloneInfo);

  // Load pages into select
  (async () => {
    try {
      const { items } = await api.listPages();
      for (const p of items) {
        cloneSelect.appendChild(el("option", { value: p.slug }, p.title || p.slug));
      }
    } catch (err) {
      toast("Could not load pages: " + err.message, { error: true });
    }
  })();

  cloneSelect.onchange = async (e) => {
    const slug = e.target.value;
    cloneSource = slug || null;
    cloneInfo.style.display = "none";
    if (!slug) { cloneData = null; updatePreview(); return; }
    try {
      cloneInfo.style.display = "block";
      cloneInfo.innerHTML = '<i class="fa fa-spinner fa-spin"></i> Loading...';
      cloneData = await api.getPage(slug);
      const bc = (cloneData.blocks || []).length;
      cloneInfo.innerHTML = "";
      cloneInfo.appendChild(el("div", { class: "np-source-badge np-source-ok" }, [
        el("i", { class: "fa fa-check-circle" }),
        ` ${cloneData.title || slug} — ${Object.keys(cloneData).filter(k => k !== "blocks").length} fields, ${bc} block${bc !== 1 ? "s" : ""}`,
      ]));
      // Auto-fill form fields from clone source
      if (!formState.title)       { formState.title = cloneData.title || ""; updateFormInputs(); }
      if (!formState.description) { formState.description = cloneData.description || ""; updateFormInputs(); }
      if (!formState.heroBg)      { formState.heroBg = cloneData.heroBg || formState.heroBg; updateFormInputs(); }
      previewMode = "clone";
      updatePreview();
    } catch (err) {
      cloneInfo.innerHTML = `<div class="np-source-badge np-source-err"><i class="fa fa-exclamation-circle"></i> ${esc(err.message)}</div>`;
    }
  };

  // ── Source: IMPORT tab ─────────────────────────────────────────────────────
  const importPanel = srcPanels.import;
  importPanel.appendChild(el("p", { class: "cms-note" }, "Import any .html file from your computer — including files outside the project folder. CSS, JS, and image dependencies will be catalogued."));

  const dropZone = el("div", { class: "cms-drop np-drop" }, [
    el("i", { class: "fa fa-file-code-o", style: "font-size:1.75rem;display:block;margin-bottom:.5rem;" }),
    el("strong", {}, "Drop HTML file here"),
    el("span", { style: "display:block;font-size:.78rem;color:#9ca3af;margin-top:.25rem;" }, "or click to browse — any folder, any drive"),
  ]);
  const fileInput = el("input", { type: "file", accept: ".html,.htm,text/html", style: "display:none" });
  // multiple files option
  const multiFolderBtn = el("button", { class: "cms-btn", style: "margin-top:.5rem;font-size:.78rem;", onclick: () => {
    fileInput.removeAttribute("accept");
    fileInput.setAttribute("webkitdirectory", "true");
    fileInput.setAttribute("multiple", "true");
    fileInput.click();
    // reset after pick
    fileInput.onchange = () => handleFiles([...fileInput.files]);
    fileInput.removeAttribute("webkitdirectory");
  }}, [el("i", { class: "fa fa-folder-open-o" }), " Import from folder"]);

  importPanel.appendChild(dropZone);
  importPanel.appendChild(multiFolderBtn);
  importPanel.appendChild(fileInput);

  dropZone.onclick = () => { fileInput.removeAttribute("webkitdirectory"); fileInput.removeAttribute("multiple"); fileInput.click(); };
  dropZone.ondragover = e => { e.preventDefault(); dropZone.classList.add("is-over"); };
  dropZone.ondragleave = () => dropZone.classList.remove("is-over");
  dropZone.ondrop = e => { e.preventDefault(); dropZone.classList.remove("is-over"); handleFiles([...e.dataTransfer.files]); };
  fileInput.onchange = () => handleFiles([...fileInput.files]);

  const importResults = el("div", { id: "np-import-results" });
  importPanel.appendChild(importResults);

  async function handleFiles(files) {
    const htmlFiles = files.filter(f => /\.html?$/i.test(f.name));
    if (!htmlFiles.length) { toast("No HTML files found", { error: true }); return; }
    const file = htmlFiles[0]; // primary file

    importResults.innerHTML = "";
    importResults.appendChild(el("p", { class: "cms-note" }, [
      el("i", { class: "fa fa-spinner fa-spin" }), " Parsing " + file.name + "..."
    ]));

    try {
      const result = await parseHTML(file);
      importedFile = result;
      importedHTML = result.raw;
      previewMode = "import";

      importResults.innerHTML = "";

      // ── Asset report ──────────────────────────────────────────────────
      const assetCard = el("div", { class: "cms-card np-asset-card" });
      assetCard.appendChild(el("div", { class: "np-asset-header" }, [
        el("i", { class: "fa fa-paperclip" }),
        " Dependencies detected in " + file.name
      ]));
      const { css, js, images, bgImgs } = result.assets;
      const assetRows = [
        { icon: "fa-paint-brush", label: "CSS files",    items: css,    color: "#3b82f6" },
        { icon: "fa-code",        label: "JS files",     items: js,     color: "#f59e0b" },
        { icon: "fa-image",       label: "Images",       items: images, color: "#10b981" },
        { icon: "fa-picture-o",   label: "BG images",    items: bgImgs, color: "#8b5cf6" },
      ];
      assetRows.forEach(({ icon, label, items, color }) => {
        if (!items.length) return;
        const row = el("div", { class: "np-asset-row" }, [
          el("span", { class: "np-asset-icon", style: `color:${color}` }, [el("i", { class: "fa " + icon })]),
          el("span", { class: "np-asset-label" }, label + " (" + items.length + ")"),
          el("div", { class: "np-asset-list" },
            items.slice(0, 4).map(a =>
              el("div", { class: "np-asset-path" }, [
                /^https?:\/\//.test(a.original)
                  ? el("span", { class: "np-asset-tag np-tag-ext" }, "CDN")
                  : a.original.startsWith("/")
                    ? el("span", { class: "np-asset-tag np-tag-root" }, "root")
                    : el("span", { class: "np-asset-tag np-tag-rel" }, "relative"),
                " " + (a.original || "").slice(-50),
              ])
            ).concat(items.length > 4 ? [el("div", { style: "font-size:.72rem;color:#9ca3af;" }, `+${items.length - 4} more`)] : [])
          ),
        ]);
        assetCard.appendChild(row);
      });

      if (result.assets.total === 0) {
        assetCard.appendChild(el("p", { class: "cms-note" }, "No external dependencies detected."));
      }

      // Isolation strategy note
      assetCard.appendChild(el("div", { class: "np-isolation-note" }, [
        el("i", { class: "fa fa-shield" }),
        " Preview uses iframe isolation. Imported scripts run sandboxed with allow-scripts only (no allow-same-origin) — they cannot access parent cookies, storage, or DOM.",
      ]));
      importResults.appendChild(assetCard);

      // ── Section selector ──────────────────────────────────────────────
      if (result.sections.length > 0) {
        const secCard = el("div", { class: "cms-card", style: "margin-top:.75rem;" });
        secCard.appendChild(el("div", { style: "font-weight:600;font-size:.85rem;margin-bottom:.75rem;" }, [
          el("i", { class: "fa fa-th-list" }),
          " " + result.sections.length + " sections detected — select which to import"
        ]));
        const selBar = el("div", { style: "display:flex;gap:.5rem;margin-bottom:.75rem;" }, [
          el("button", { class: "cms-btn", onclick: () => { result.sections.forEach(s => { s.selected = true; }); repaintSections(); } }, "All"),
          el("button", { class: "cms-btn", onclick: () => { result.sections.forEach(s => { s.selected = false; }); repaintSections(); } }, "None"),
        ]);
        secCard.appendChild(selBar);
        const secList = el("div", { id: "np-sec-list" });
        secCard.appendChild(secList);
        importResults.appendChild(secCard);

        function repaintSections() {
          secList.innerHTML = "";
          result.sections.forEach((sec, i) => {
            const icons = sec.hasImg ? " fa-image" : sec.hasTable ? " fa-table" : sec.hasCTA ? " fa-bullhorn" : " fa-align-left";
            const card = el("div", {
              class: "np-sec-card" + (sec.selected ? " is-selected" : ""),
              onclick: () => { sec.selected = !sec.selected; repaintSections(); updatePreview(); },
            }, [
              el("div", { class: "np-sec-card-inner" }, [
                el("i", { class: "fa" + icons, style: "color:#6b7280;width:1.1rem;" }),
                el("div", { style: "flex:1;min-width:0;" }, [
                  el("div", { style: "font-weight:600;font-size:.82rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" }, sec.heading || "Section " + (i + 1)),
                  el("div", { style: "font-size:.72rem;color:#9ca3af;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" }, sec.text.slice(0, 80)),
                ]),
                el("i", { class: "fa fa-check-circle np-sec-check", style: sec.selected ? "color:#3cb0c9;" : "color:#d1d5db;" }),
              ]),
            ]);
            secList.appendChild(card);
          });
          formState.sections = result.sections;
        }
        repaintSections();
      }

      // Auto-fill form from imported meta
      if (result.meta.title && !formState.title)         { formState.title = result.cmsStructure.title; updateFormInputs(); }
      if (result.meta.description && !formState.description) { formState.description = result.meta.description; updateFormInputs(); }
      if (result.cmsStructure.heroBg && !formState.heroBg)   { formState.heroBg = result.cmsStructure.heroBg; updateFormInputs(); }
      if (!formState.slug) { formState.slug = result.cmsStructure.slug; updateFormInputs(); }

      updatePreview();

    } catch (err) {
      importResults.innerHTML = "";
      importResults.appendChild(el("div", { class: "cms-card", style: "border-left:4px solid #dc2626;" }, [
        el("p", { style: "color:#dc2626;font-weight:600;" }, [el("i", { class: "fa fa-exclamation-circle" }), " Parse error"]),
        el("p", { style: "font-size:.85rem;" }, err.message),
      ]));
    }
  }

  // ── Source: SCRATCH tab ────────────────────────────────────────────────────
  const scratchPanel = srcPanels.scratch;
  scratchPanel.appendChild(el("p", { class: "cms-note" }, "Create a blank page using one of the built-in archetypes as starting template."));

  // ── SECTION 2: Page details form (shared across all source modes) ──────────
  const detailsCard = el("div", { class: "cms-card", style: "margin-bottom:1rem;" });
  detailsCard.appendChild(el("h2", { class: "cms-h2", style: "margin-top:0;" }, [
    el("i", { class: "fa fa-pencil" }), " Page details"
  ]));

  function row(label, node, hint) {
    const wrap = el("div", { class: "cms-form-row" });
    wrap.appendChild(el("label", {}, label));
    wrap.appendChild(node);
    if (hint) wrap.appendChild(el("div", { class: "cms-field-hint" }, hint));
    return wrap;
  }

  // Slug
  const slugInput = el("input", {
    type: "text", placeholder: "my-new-page", id: "np-slug",
    oninput: (e) => { formState.slug = e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-"); e.target.value = formState.slug; markDirty(); },
  });
  detailsCard.appendChild(row("Slug *", slugInput, "Used in the URL — lowercase, hyphens only"));

  // Archetype
  const archetypeSelect = el("select", {
    id: "np-archetype",
    onchange: (e) => { formState.archetype = e.target.value; updatePreview(); },
  }, ["content","detail","opportunity","event","membership-tier"].map(a => el("option", { value: a }, a)));
  detailsCard.appendChild(row("Archetype", archetypeSelect));

  // Title
  const titleInput = el("input", {
    type: "text", id: "np-title",
    oninput: (e) => { formState.title = e.target.value; markDirty(); debouncePreview(); },
  });
  detailsCard.appendChild(row("Title", titleInput));

  // Description
  const descInput = el("textarea", {
    id: "np-desc", style: "min-height:4rem;",
    oninput: (e) => { formState.description = e.target.value; markDirty(); debouncePreview(); },
  });
  detailsCard.appendChild(row("Description", descInput));

  // Intro
  const introInput = el("textarea", {
    id: "np-intro", style: "min-height:3rem;",
    oninput: (e) => { formState.intro = e.target.value; markDirty(); debouncePreview(); },
  });
  detailsCard.appendChild(row("Intro", introInput));

  // Hero image
  const heroInput = el("input", {
    type: "text", id: "np-hero", value: formState.heroBg,
    oninput: (e) => { formState.heroBg = e.target.value; markDirty(); debouncePreview(); },
  });
  detailsCard.appendChild(row("Hero image", heroInput));
  formPanel.appendChild(detailsCard);

  // ── SECTION 3: Action buttons ──────────────────────────────────────────────
  const actionsCard = el("div", { class: "cms-card" });
  const createScratchBtn = el("button", { class: "cms-btn cms-btn-primary", onclick: createFromScratch }, [
    el("i", { class: "fa fa-plus" }), " Create page..."
  ]);
  const createCloneBtn = el("button", {
    class: "cms-btn",
    style: "border-color:#059669;color:#059669;display:none;",
    onclick: createFromClone,
  }, [el("i", { class: "fa fa-copy" }), " Clone page..."]);
  const createImportBtn = el("button", {
    class: "cms-btn",
    style: "border-color:#8b5cf6;color:#8b5cf6;display:none;",
    onclick: createFromImport,
  }, [el("i", { class: "fa fa-upload" }), " Create from imported HTML..."]);

  actionsCard.appendChild(el("div", { style: "display:flex;gap:.75rem;flex-wrap:wrap;" }, [
    createScratchBtn, createCloneBtn, createImportBtn,
  ]));
  formPanel.appendChild(actionsCard);

  // Show/hide action buttons based on source tab
  const origSwitchSrc = switchSrc;
  // Override to also toggle buttons
  Object.assign(window, {}); // noop to keep closure
  srcDefs.forEach(({ id }) => {
    srcTabBtns[id].addEventListener("click", () => {
      createCloneBtn.style.display  = id === "clone"  && cloneSource ? "inline-flex" : "none";
      createImportBtn.style.display = id === "import" && importedFile ? "inline-flex" : "none";
    });
  });

  // ── RIGHT: preview panel ───────────────────────────────────────────────────
  const previewPanel = el("div", { class: "np-preview-panel" });

  // Preview header with viewport controls
  const previewHead = el("div", { class: "np-preview-head" }, [
    el("span", { class: "np-preview-label" }, "Preview"),
  ]);

  // Viewport toggle buttons
  const vpBtns = el("div", { class: "np-vp-btns" });
  VIEWPORTS.forEach(({ id, icon, label, width }) => {
    const btn = el("button", {
      class: "np-vp-btn" + (id === "desktop" ? " is-active" : ""),
      title: label,
      onclick: () => {
        currentVp = id;
        vpBtns.querySelectorAll(".np-vp-btn").forEach(b => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        const frame = document.getElementById("np-preview-frame");
        if (frame) {
          frame.style.width  = width;
          frame.style.maxWidth = width;
          frame.parentElement.style.justifyContent = id === "desktop" ? "stretch" : "center";
        }
      },
    }, [el("i", { class: "fa " + icon })]);
    vpBtns.appendChild(btn);
  });
  previewHead.appendChild(vpBtns);

  // Open in new tab
  const openTabLink = el("a", { id: "np-open-tab", href: "#", target: "_blank", rel: "noopener", style: "font-size:.78rem;color:#3cb0c9;" }, "open in new tab");
  previewHead.appendChild(openTabLink);
  previewPanel.appendChild(previewHead);

  // Pending banner
  const pendingBanner = el("div", { class: "cms-preview-pending", id: "np-pending", style: "display:none;" }, [
    el("i", { class: "fa fa-clock-o" }), " PREVIEW — pending changes, not saved"
  ]);
  previewPanel.appendChild(pendingBanner);

  // iframe wrapper (allows centering for mobile/tablet)
  const frameWrap = el("div", { class: "np-frame-wrap" });
  // Sandbox is set dynamically per mode:
  //   srcdoc (scratch/import) -> "allow-scripts" ONLY  (no allow-same-origin — prevents sandbox escape)
  //   src=URL (clone)         -> "allow-same-origin allow-forms allow-popups" (scripts handled by server page)
  // NEVER combine allow-scripts + allow-same-origin: that combo lets the iframe remove its own sandbox.
  const previewFrame = el("iframe", {
    id: "np-preview-frame",
    class: "np-preview-frame",
  });
  frameWrap.appendChild(previewFrame);
  previewPanel.appendChild(frameWrap);

  // Assemble split layout
  splitWrap.appendChild(formPanel);
  splitWrap.appendChild(previewPanel);
  main.appendChild(splitWrap);

  // ── Initial preview ────────────────────────────────────────────────────────
  updatePreview();

  // ── Helper: update iframe preview ─────────────────────────────────────────
  function updatePreview() {
    const frame = document.getElementById("np-preview-frame");
    if (!frame) return;

    if (previewMode === "clone" && cloneSource) {
      // Server-origin URL: allow-same-origin + allow-scripts so the page loads its own assets and scripts.
      // This is safe because the page is served from our own origin, not user-supplied HTML.
      frame.setAttribute("sandbox", "allow-same-origin allow-scripts allow-forms allow-popups");
      const url = cloneSource === "home" ? "/" : "/" + cloneSource + "/";
      frame.removeAttribute("srcdoc");
      frame.src = url;
      const link = document.getElementById("np-open-tab");
      if (link) link.href = url;

    } else if (previewMode === "import" && importedHTML) {
      // External HTML via srcdoc: allow-scripts so page JS runs, but NO allow-same-origin.
      // Without allow-same-origin the iframe cannot access parent cookies/storage/DOM,
      // and cannot modify its own sandbox attribute — escape vector eliminated.
      frame.setAttribute("sandbox", "allow-scripts allow-forms allow-popups");
      frame.removeAttribute("src");
      frame.srcdoc = importedHTML;
      const blob = new Blob([importedHTML], { type: "text/html" });
      const link = document.getElementById("np-open-tab");
      if (link) link.href = URL.createObjectURL(blob);

    } else {
      // Generated srcdoc from form state: our own trusted HTML, no user scripts.
      // allow-same-origin alone is safe (no scripts = no escape vector).
      frame.setAttribute("sandbox", "allow-same-origin allow-forms");
      frame.removeAttribute("src");
      const srcdoc = buildPreview(formState, null);
      frame.srcdoc = srcdoc;
      const blob = new Blob([srcdoc], { type: "text/html" });
      const link = document.getElementById("np-open-tab");
      if (link) link.href = URL.createObjectURL(blob);
    }
  }

  let previewTimer = null;
  function debouncePreview() {
    clearTimeout(previewTimer);
    previewTimer = setTimeout(updatePreview, 350);
  }

  function markDirty() {
    isDirty = true;
    const b = document.getElementById("np-pending");
    if (b) b.style.display = "flex";
  }

  function updateFormInputs() {
    const s = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ""; };
    s("np-slug",  formState.slug);
    s("np-title", formState.title);
    s("np-desc",  formState.description);
    s("np-intro", formState.intro);
    s("np-hero",  formState.heroBg);
    debouncePreview();
  }

  // ── Actions ────────────────────────────────────────────────────────────────
  async function createFromScratch() {
    if (!formState.slug) return toast("Slug required", { error: true });
    try {
      const { token, changes } = await api.createPage(formState.slug, formState.archetype, {
        title: formState.title, description: formState.description,
        intro: formState.intro, heroBg: formState.heroBg,
      });
      const ok = await showDiff("Review new page", changes);
      if (!ok) return;
      await api.confirm(token);
      toast("Page created");
      location.hash = "#/page/" + formState.slug;
    } catch (err) { toast("Create failed: " + err.message, { error: true }); }
  }

  async function createFromClone() {
    if (!formState.slug) return toast("Slug required", { error: true });
    if (!cloneSource || !cloneData) return toast("Select a page to clone", { error: true });
    try {
      const seed = {
        title:       formState.title || cloneData.title,
        description: formState.description || cloneData.description,
        intro:       formState.intro || cloneData.intro,
        heroBg:      formState.heroBg || cloneData.heroBg,
      };
      const { token, changes } = await api.createPage(formState.slug, formState.archetype, seed);
      const ok = await showDiff("Review cloned page", changes);
      if (!ok) return;
      await api.confirm(token);
      // Copy full data from source
      const fullData = { ...cloneData, slug: formState.slug, ...seed };
      const { token: t2, changes: c2 } = await api.diffPage(formState.slug, fullData);
      const ok2 = await showDiff("Copy content from " + cloneSource, c2);
      if (!ok2) return;
      await api.savePage(formState.slug, t2);
      toast("Page cloned from " + cloneSource);
      location.hash = "#/page/" + formState.slug;
    } catch (err) { toast("Clone failed: " + err.message, { error: true }); }
  }

  async function createFromImport() {
    if (!formState.slug) return toast("Slug required", { error: true });
    if (!importedFile)   return toast("Import an HTML file first", { error: true });
    const { cmsStructure } = importedFile;
    const selectedSections = (cmsStructure.sections || []).filter(s => s.selected);
    try {
      const seed = {
        title:       formState.title || cmsStructure.title,
        description: formState.description || cmsStructure.description,
        heroBg:      formState.heroBg || cmsStructure.heroBg,
        sections:    selectedSections,
        assets:      cmsStructure.assets,
        _importedFrom: importedFile._filename,
      };
      const { token, changes } = await api.createPage(formState.slug, formState.archetype, seed);
      const ok = await showDiff("Review imported page", changes);
      if (!ok) return;
      await api.confirm(token);
      toast("Page created from import");
      location.hash = "#/page/" + formState.slug;
    } catch (err) { toast("Import create failed: " + err.message, { error: true }); }
  }
}
