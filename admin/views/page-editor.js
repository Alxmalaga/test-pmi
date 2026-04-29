// page-editor.js — v3
// Changes vs v2:
//   - Preview integrated inline (right column iframe) — NOT a floating panel
//   - Toolbar matches image 2: ← Pages | slug | 🕐 | [spacer] | Ctrl hint | Preview | Revert | Save…
//   - Preview column shows "PREVIEW — pending changes, not saved" banner when draft differs from saved
//   - Import from external file: new tab "Import" in the tab bar
//   - pageContext defined before renderForm() (TDZ fix)

import { api } from "../api.js";
import { el, showDiff, toast } from "../ui.js";
import { renderBlockBuilder } from "./block-builder.js";
import { renderSEOPanel } from "../seo-panel.js";
import { renderI18nPanel } from "../i18n-panel.js";
import { attachAIButton } from "../ai-generator.js";
import { parseHTMLFile } from "../html-parser.js";

export async function render(main, slug) {
  main.innerHTML = "";
  const data = await api.getPage(slug);
  const draftKey = "cms:draft:" + slug;
  const saved = localStorage.getItem(draftKey);
  let state = saved ? JSON.parse(saved) : JSON.parse(JSON.stringify(data));
  // Strip stale blob URLs from draft (they come from previous sessions and are invalid)
  if (saved) sanitizeBlobs(state);
  if (!Array.isArray(state.blocks)) state.blocks = [];
  if (!state.seo) state.seo = {};
  if (!state.i18n) state.i18n = {};

  let isDirty = !!saved; // track if draft differs from saved

  // ── Keyboard shortcuts ──────────────────────────────────────────────────────
  const kbHandler = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); save(); }
    if ((e.ctrlKey || e.metaKey) && e.key === "p") { e.preventDefault(); refreshPreview(true); }
  };
  document.addEventListener("keydown", kbHandler);
  window.onhashchange = ((orig) => (...args) => {
    document.removeEventListener("keydown", kbHandler);
    if (orig) orig(...args);
  })(window.onhashchange);

  // ── Toolbar — matches image 2 exactly ──────────────────────────────────────
  const bar = el("div", { class: "cms-editor-bar" }, [
    el("a", { class: "cms-btn cms-btn-ghost", href: "#/pages" }, [el("i", { class: "fa fa-arrow-left" }), " Pages"]),
    el("strong", {}, slug),
    el("a", { class: "cms-btn cms-btn-ghost", href: "#/history/" + slug, title: "Revision history" }, [el("i", { class: "fa fa-history" })]),
    el("span", { class: "cms-spacer" }),
    el("span", { class: "cms-note", style: "font-size:.72rem;margin:0;color:#9ca3af;" }, "Ctrl+S save · Ctrl+P preview"),
    el("button", { class: "cms-btn", onclick: () => refreshPreview(true) }, [el("i", { class: "fa fa-refresh" }), " Preview"]),
    el("button", { class: "cms-btn", onclick: revert }, [el("i", { class: "fa fa-undo" }), " Revert"]),
    el("button", { class: "cms-btn cms-btn-primary", onclick: save }, [el("i", { class: "fa fa-save" }), " Save..."]),
  ]);
  main.appendChild(bar);

  // ── Editor layout: left form col + right integrated preview ────────────────
  const editorWrap = el("div", { class: "cms-editor" });
  const formCol = el("div", { class: "cms-form-col" });

  // ── Tab bar: Fields | Blocks | SEO | Languages | Import ───────────────────
  const tabDefs = [
    { id: "fields",   icon: "fa-list",        label: "Fields" },
    { id: "blocks",   icon: "fa-cubes",       label: "Blocks" },
    { id: "seo",      icon: "fa-search",      label: "SEO" },
    { id: "languages",icon: "fa-language",    label: "Languages" },
    { id: "import",   icon: "fa-upload",      label: "Import" },
  ];
  const tabBar = el("div", { class: "bb-tab-bar" });
  const tabBtns = {};
  const tabPanels = {};

  tabDefs.forEach(({ id, icon, label }) => {
    const btn = el("button", {
      class: "bb-tab" + (id === "fields" ? " is-active" : ""),
      onclick: () => switchTab(id),
    }, [el("i", { class: "fa " + icon }), " " + label]);
    tabBtns[id] = btn;
    tabBar.appendChild(btn);
    const panel = el("div", { id: "pe-panel-" + id, style: id !== "fields" ? "display:none;" : "" });
    tabPanels[id] = panel;
    formCol.appendChild(panel);
  });
  formCol.insertBefore(tabBar, formCol.firstChild);

  // ── Integrated preview column (image 2 style) ──────────────────────────────
  const pendingBanner = el("div", { class: "cms-preview-pending", id: "cms-preview-pending", style: "display:none;" }, [
    el("i", { class: "fa fa-clock-o" }), " PREVIEW — pending changes, not saved"
  ]);
  const previewCol = el("div", { class: "cms-preview-col" }, [
    el("div", { class: "cms-preview-head" }, [
      el("span", {}, "Preview (draft)"),
      el("a", { id: "cms-preview-openlink", href: "#", target: "_blank", rel: "noopener" }, "open in new tab"),
    ]),
    pendingBanner,
    el("iframe", { class: "cms-preview-frame", id: "cms-preview-frame" }),
  ]);
  editorWrap.appendChild(formCol);
  editorWrap.appendChild(previewCol);
  main.appendChild(editorWrap);

  // ── Tab switching ──────────────────────────────────────────────────────────
  function switchTab(id) {
    Object.entries(tabBtns).forEach(([tid, btn]) => btn.classList.toggle("is-active", tid === id));
    Object.entries(tabPanels).forEach(([tid, panel]) => { panel.style.display = tid === id ? "" : "none"; });
    if (id === "seo" && !tabPanels.seo._rendered) {
      renderSEOPanel(tabPanels.seo, state, persistDraft);
      tabPanels.seo._rendered = true;
    }
    if (id === "languages" && !tabPanels.languages._rendered) {
      renderI18nPanel(tabPanels.languages, state, persistDraft);
      tabPanels.languages._rendered = true;
    }
    if (id === "import" && !tabPanels.import._rendered) {
      renderImportTab(tabPanels.import);
      tabPanels.import._rendered = true;
    }
  }

  // ── pageContext BEFORE renderForm (TDZ fix) ────────────────────────────────
  const pageContext = state.title || state.description || slug;

  // ── Fields tab ────────────────────────────────────────────────────────────
  renderForm();

  // ── Blocks tab ────────────────────────────────────────────────────────────
  const blocksPanel = tabPanels.blocks;
  const builderApi = renderBlockBuilder(blocksPanel, state.blocks, {
    onChange: (blocks) => {
      state.blocks = blocks;
      tabBtns.blocks.innerHTML = "";
      tabBtns.blocks.appendChild(el("i", { class: "fa fa-cubes" }));
      tabBtns.blocks.appendChild(document.createTextNode(" Blocks" + (blocks.length ? ` (${blocks.length})` : "")));
      persistDraft();
    },
  });
  if (state.blocks.length) {
    tabBtns.blocks.innerHTML = "";
    tabBtns.blocks.appendChild(el("i", { class: "fa fa-cubes" }));
    tabBtns.blocks.appendChild(document.createTextNode(` Blocks (${state.blocks.length})`));
  }

  refreshPreview();

  // ── Import tab — load HTML from external folder ────────────────────────────
  function renderImportTab(container) {
    container.innerHTML = "";

    container.appendChild(el("h2", { class: "cms-h2", style: "margin-top:0;" }, [
      el("i", { class: "fa fa-upload" }), " Import from external file"
    ]));
    container.appendChild(el("p", { class: "cms-note" },
      "Open an HTML file from any folder on your computer. The importer will extract blocks and fields automatically."
    ));

    // ── Drop zone ──────────────────────────────────────────────────────────
    const dropZone = el("div", { class: "cms-drop imp-drop" }, [
      el("i", { class: "fa fa-file-code-o", style: "font-size:2rem;display:block;margin-bottom:.5rem;" }),
      el("strong", {}, "Drop an HTML file here"),
      el("span", { style: "display:block;font-size:.8rem;margin-top:.3rem;color:#9ca3af;" },
        "or click to open from any folder — including outside the project directory"),
    ]);
    const fileInput = el("input", { type: "file", accept: ".html,text/html", style: "display:none" });
    container.appendChild(dropZone);
    container.appendChild(fileInput);

    dropZone.onclick = () => fileInput.click();
    dropZone.ondragover = (e) => { e.preventDefault(); dropZone.classList.add("is-over"); };
    dropZone.ondragleave = () => dropZone.classList.remove("is-over");
    dropZone.ondrop = (e) => { e.preventDefault(); dropZone.classList.remove("is-over"); handleFile(e.dataTransfer.files[0]); };
    fileInput.onchange = () => { if (fileInput.files[0]) handleFile(fileInput.files[0]); };

    // ── Results area ───────────────────────────────────────────────────────
    const resultsArea = el("div", { id: "imp-results" });
    container.appendChild(resultsArea);

    async function handleFile(file) {
      if (!file) return;
      resultsArea.innerHTML = "";
      const status = el("p", { class: "cms-note" }, [
        el("i", { class: "fa fa-spinner fa-spin" }), " Parsing " + file.name + "..."
      ]);
      resultsArea.appendChild(status);

      try {
        const { blocks: parsed, meta, raw } = await parseHTMLFile(file);

        status.remove();

        // ── Meta preview card ────────────────────────────────────────────
        if (meta.title || meta.description) {
          const metaCard = el("div", { class: "cms-card", style: "margin-bottom:1rem;" });
          metaCard.appendChild(el("div", { style: "font-weight:600;font-size:.85rem;margin-bottom:.5rem;" }, [
            el("i", { class: "fa fa-info-circle" }), " Detected metadata"
          ]));
          if (meta.title)       metaCard.appendChild(el("div", { style: "font-size:.82rem;" }, [el("strong", {}, "Title: "), meta.title]));
          if (meta.description) metaCard.appendChild(el("div", { style: "font-size:.82rem;" }, [el("strong", {}, "Description: "), meta.description]));
          if (meta.lang)        metaCard.appendChild(el("div", { style: "font-size:.82rem;" }, [el("strong", {}, "Language: "), meta.lang]));
          resultsArea.appendChild(metaCard);
        }

        // ── Block selection ──────────────────────────────────────────────
        const selCard = el("div", { class: "cms-card", style: "margin-bottom:1rem;" });
        selCard.appendChild(el("div", { style: "font-weight:600;font-size:.85rem;margin-bottom:.75rem;" }, [
          el("i", { class: "fa fa-cubes" }),
          " " + parsed.length + " block" + (parsed.length !== 1 ? "s" : "") + " detected — select which to import"
        ]));

        const selected = new Set(parsed.map((_, i) => i)); // all selected by default
        const ICONS = { hero:"fa-image", cards:"fa-th-large", textImage:"fa-columns", table:"fa-table", testimonial:"fa-quote-left", cta:"fa-bullhorn", "gdlr-wrapper":"fa-code" };

        if (!parsed.length) {
          selCard.appendChild(el("p", { class: "cms-note" }, "No blocks detected. The HTML may not have recognizable sections."));
        } else {
          // Select all / none bar
          const selBar = el("div", { style: "display:flex;gap:.5rem;margin-bottom:.75rem;" }, [
            el("button", { class: "cms-btn", onclick: () => { parsed.forEach((_, i) => { selected.add(i); cards[i].classList.add("is-selected"); }); } }, "Select all"),
            el("button", { class: "cms-btn", onclick: () => { selected.clear(); cards.forEach(c => c.classList.remove("is-selected")); } }, "Select none"),
          ]);
          selCard.appendChild(selBar);

          const cards = [];
          parsed.forEach((block, i) => {
            const icon = ICONS[block.type] || "fa-cube";
            const card = el("div", { class: "bb-import-card cms-card is-selected", style: "margin-bottom:.5rem;cursor:pointer;border:2px solid #3cb0c9;" }, [
              el("div", { style: "display:flex;align-items:center;gap:.65rem;" }, [
                el("i", { class: "fa " + icon, style: "color:#3cb0c9;font-size:1.1rem;width:1.2rem;" }),
                el("div", {}, [
                  el("div", { style: "font-weight:600;font-size:.85rem;" }, block.type),
                  el("div", { style: "font-size:.78rem;color:#6b7280;" }, block.heading || block.title || "(no heading)"),
                ]),
                el("i", { class: "fa fa-check-circle", style: "margin-left:auto;color:#3cb0c9;font-size:1rem;" }),
              ]),
            ]);
            card.onclick = () => {
              if (selected.has(i)) {
                selected.delete(i);
                card.classList.remove("is-selected");
                card.style.borderColor = "#e5e7eb";
                card.querySelector(".fa-check-circle").style.color = "#d1d5db";
              } else {
                selected.add(i);
                card.classList.add("is-selected");
                card.style.borderColor = "#3cb0c9";
                card.querySelector(".fa-check-circle").style.color = "#3cb0c9";
              }
            };
            cards.push(card);
            selCard.appendChild(card);
          });
        }
        resultsArea.appendChild(selCard);

        // ── Field mapping card ───────────────────────────────────────────
        const fieldCard = el("div", { class: "cms-card", style: "margin-bottom:1rem;" });
        fieldCard.appendChild(el("div", { style: "font-weight:600;font-size:.85rem;margin-bottom:.75rem;" }, [
          el("i", { class: "fa fa-sliders" }), " Field mapping (optional)"
        ]));
        fieldCard.appendChild(el("p", { class: "cms-note" }, "Optionally copy detected metadata into page fields:"));

        const fieldChecks = {};
        const fieldMappings = [
          { from: "title",       to: "title",       label: "Title" },
          { from: "description", to: "description", label: "Description" },
          { from: "ogImage",     to: "heroBg",      label: "Hero image (from og:image)" },
        ];
        fieldMappings.forEach(({ from, to, label }) => {
          const val = meta[from] || "";
          if (!val) return;
          const row = el("div", { style: "display:flex;align-items:center;gap:.5rem;margin-bottom:.4rem;font-size:.85rem;" }, [
            el("input", { type: "checkbox", id: "imp-" + from, checked: "checked" }),
            el("label", { for: "imp-" + from }, [
              el("strong", {}, label + ": "),
              el("span", { style: "color:#6b7280;" }, val.slice(0, 60) + (val.length > 60 ? "..." : "")),
            ]),
          ]);
          fieldChecks[to] = { el: row.querySelector("input"), value: val };
          fieldCard.appendChild(row);
        });

        if (Object.keys(fieldChecks).length) {
          resultsArea.appendChild(fieldCard);
        }

        // ── Destination: append vs replace ───────────────────────────────
        const destCard = el("div", { class: "cms-card", style: "margin-bottom:1rem;" });
        destCard.appendChild(el("div", { style: "font-weight:600;font-size:.85rem;margin-bottom:.5rem;" }, [
          el("i", { class: "fa fa-database" }), " Import destination"
        ]));
        const modeAppend  = el("input", { type: "radio", name: "imp-mode", value: "append",  checked: "checked", id: "imp-append" });
        const modeReplace = el("input", { type: "radio", name: "imp-mode", value: "replace", id: "imp-replace" });
        destCard.appendChild(el("div", { style: "display:flex;flex-direction:column;gap:.4rem;font-size:.875rem;" }, [
          el("label", { style: "display:flex;align-items:center;gap:.5rem;" }, [modeAppend,  " Append blocks to existing page blocks"]),
          el("label", { style: "display:flex;align-items:center;gap:.5rem;" }, [modeReplace, " Replace all existing blocks with imported blocks"]),
        ]));
        resultsArea.appendChild(destCard);

        // ── Import button ─────────────────────────────────────────────────
        const importBtn = el("button", { class: "cms-btn cms-btn-primary", style: "width:100%;justify-content:center;", onclick: applyImport }, [
          el("i", { class: "fa fa-check" }), " Apply import to this page"
        ]);
        resultsArea.appendChild(importBtn);

        function applyImport() {
          const selectedBlocks = parsed.filter((_, i) => selected.has(i));
          const mode = modeReplace.checked ? "replace" : "append";

          // Apply field mappings
          for (const [to, { el: chk, value }] of Object.entries(fieldChecks)) {
            if (chk.checked) state[to] = value;
          }

          // Apply blocks
          if (mode === "replace") {
            state.blocks = selectedBlocks;
          } else {
            state.blocks = [...(state.blocks || []), ...selectedBlocks];
          }

          // Update builder UI
          builderApi.setBlocks(state.blocks);
          tabBtns.blocks.innerHTML = "";
          tabBtns.blocks.appendChild(el("i", { class: "fa fa-cubes" }));
          tabBtns.blocks.appendChild(document.createTextNode(` Blocks (${state.blocks.length})`));

          persistDraft();
          renderForm();

          toast(`Imported ${selectedBlocks.length} block${selectedBlocks.length !== 1 ? "s" : ""} — switch to Blocks tab to review`);
          switchTab("blocks");
        }

      } catch (err) {
        resultsArea.innerHTML = "";
        resultsArea.appendChild(el("div", { class: "cms-card", style: "border-left:4px solid #dc2626;" }, [
          el("p", { style: "color:#dc2626;font-weight:600;" }, [el("i", { class: "fa fa-exclamation-circle" }), " Import error"]),
          el("p", { style: "font-size:.85rem;" }, err.message),
        ]));
        console.error(err);
      }
    }
  }

  // ── Field form ────────────────────────────────────────────────────────────
  function renderForm() {
    const panel = tabPanels.fields;
    panel.innerHTML = "";
    for (const key of Object.keys(state)) {
      if (["blocks", "seo", "i18n"].includes(key)) continue;
      const fieldEl = fieldFor(key, state[key], (v) => set(key, v));
      if (typeof state[key] === "string") {
        attachAIButton(fieldEl, key, pageContext, (text) => {
          set(key, text);
          renderForm();
        });
      }
      panel.appendChild(fieldEl);
    }
    const stdMissing = ["theme", "title", "heroBg", "eyebrow", "intro", "description"].filter(k => !(k in state));
    if (stdMissing.length) {
      const add = el("select", {
        onchange: (e) => { if (!e.target.value) return; state[e.target.value] = ""; persistDraft(); renderForm(); },
      }, [el("option", { value: "" }, "Add field..."), ...stdMissing.map(k => el("option", { value: k }, k))]);
      panel.appendChild(el("div", { class: "cms-field" }, [add]));
    }
  }

  function set(key, value) { state[key] = value; persistDraft(); }

  function sanitizeBlobs(obj) {
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === "string" && v.startsWith("blob:")) {
        obj[k] = "";
      } else if (v && typeof v === "object") {
        sanitizeBlobs(v);
      }
    }
  }

  function persistDraft() {
    isDirty = true;
    // Never persist blob URLs
    const clean = JSON.parse(JSON.stringify(state));
    sanitizeBlobs(clean);
    localStorage.setItem(draftKey, JSON.stringify(clean));
    const banner = document.getElementById("cms-preview-pending");
    if (banner) banner.style.display = "flex";
    scheduleRefresh();
  }

  let refreshTimer = null;
  function scheduleRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => refreshPreview(), 400);
  }

  async function refreshPreview(force = false) {
    try {
      const { url } = await api.preview(slug, state);
      const iframe = document.getElementById("cms-preview-frame");
      const full = "http://127.0.0.1:8080" + url;
      iframe.src = full;
      document.getElementById("cms-preview-openlink").href = full;
    } catch (err) {
      toast("Preview failed: " + err.message, { error: true });
    }
  }

  function revert() {
    if (!confirm("Discard draft and restore last saved version?")) return;
    localStorage.removeItem(draftKey);
    isDirty = false;
    state = JSON.parse(JSON.stringify(data));
    if (!Array.isArray(state.blocks)) state.blocks = [];
    if (!state.seo) state.seo = {};
    if (!state.i18n) state.i18n = {};
    builderApi.setBlocks(state.blocks);
    renderForm();
    tabPanels.seo._rendered = false; tabPanels.seo.innerHTML = "";
    tabPanels.languages._rendered = false; tabPanels.languages.innerHTML = "";
    tabPanels.import._rendered = false; tabPanels.import.innerHTML = "";
    const banner = document.getElementById("cms-preview-pending");
    if (banner) banner.style.display = "none";
    refreshPreview(true);
  }

  async function save() {
    try {
      const { token, changes } = await api.diffPage(slug, state);
      const ok = await showDiff("Review changes -- " + slug, changes);
      if (!ok) return;
      await api.savePage(slug, token);
      localStorage.removeItem(draftKey);
      isDirty = false;
      const banner = document.getElementById("cms-preview-pending");
      if (banner) banner.style.display = "none";
      toast("Saved");
    } catch (err) {
      toast("Save failed: " + err.message, { error: true });
    }
  }
}

// ── Field renderers ───────────────────────────────────────────────────────────

function fieldFor(key, value, onChange) {
  const label = humanize(key);
  if (value === null || typeof value === "undefined") return textField(key, label, "", onChange);
  if (value && typeof value === "object" && !Array.isArray(value) && "icon" in value && "label" in value && Object.keys(value).length === 2)
    return eyebrowField(key, label, value, onChange);
  if (typeof value === "string") {
    if (key === "heroBg" || /^\/images\//.test(value)) return imageField(key, label, value, onChange);
    const long = value.length > 80 || value.includes("\n");
    return long ? textareaField(key, label, value, onChange) : textField(key, label, value, onChange);
  }
  if (typeof value === "boolean") {
    return el("div", { class: "cms-field" }, [el("label", {}, [
      el("input", { type: "checkbox", checked: value ? "checked" : null, onchange: e => onChange(e.target.checked) }),
      " " + label,
    ])]);
  }
  if (typeof value === "number") return textField(key, label, String(value), v => onChange(Number(v)));
  if (Array.isArray(value)) return repeaterField(key, label, value, onChange);
  if (typeof value === "object") return objectField(key, label, value, onChange);
  return textField(key, label, JSON.stringify(value), v => { try { onChange(JSON.parse(v)); } catch { onChange(v); } });
}
function textField(key, label, value, onChange) {
  return el("div", { class: "cms-field" }, [el("label", {}, label), el("input", { type: "text", value, oninput: e => onChange(e.target.value) })]);
}
function textareaField(key, label, value, onChange) {
  return el("div", { class: "cms-field" }, [el("label", {}, label), el("textarea", { oninput: e => onChange(e.target.value) }, value)]);
}
function imageField(key, label, value, onChange) {
  const previewSrc = value && !value.startsWith("blob:") ? value : "";
  const img = el("img", { class: "cms-image-picker-preview", src: previewSrc, alt: "", onerror: e => (e.target.style.opacity = "0") });
  const input = el("input", { type: "text", value, oninput: e => onChange(e.target.value), style: "flex:1" });

  const pickBtn = el("button", {
    type: "button",
    class: "cms-btn cms-btn-ghost",
    style: "margin-left:8px;",
    onclick: () => pickImageFromCms(),
    title: "Seleccionar imagen del CMS"
  }, [el("i", { class: "fa fa-folder-open" }), " Pick"]);

  const uploadBtn = el("button", {
    type: "button",
    class: "cms-btn cms-btn-ghost",
    onclick: () => uploadToCms(),
    title: "Subir imagen nueva"
  }, [el("i", { class: "fa fa-upload" }), " Upload"]);

  // ── Pick from CMS gallery (modal) ────────────────────────────────────
  async function pickImageFromCms() {
    try {
      const { items } = await api.listImages();
      const modal = document.getElementById("cms-modal");
      const title = document.getElementById("cms-modal-title");
      const body  = document.getElementById("cms-modal-body");
      const foot  = document.getElementById("cms-modal-foot");
      title.textContent = "Pick an image";
      body.innerHTML = "";
      foot.innerHTML = "";
      const grid = el("div", { class: "cms-image-grid" });
      for (const item of items) {
        const tile = el("div", { class: "cms-image-tile" }, [
          el("img", { src: item.url, alt: "" }),
          el("div", { class: "cms-image-tile-name" }, item.url.split("/").pop()),
        ]);
        tile.onclick = () => { modal.hidden = true; selectImage(item.url); };
        grid.appendChild(tile);
      }
      body.appendChild(grid);
      foot.appendChild(el("button", { class: "cms-btn cms-btn-ghost", onclick: () => { modal.hidden = true; } }, "Cancel"));
      document.getElementById("cms-modal-close").onclick = () => { modal.hidden = true; };
      modal.hidden = false;
    } catch (err) {
      console.error("[imageField] pickImageFromCms error:", err);
    }
  }

  // ── Upload new file to CMS ───────────────────────────────────────────
  function uploadToCms() {
    const fileInput = el("input", { type: "file", accept: "image/*", style: "display:none" });
    fileInput.onchange = async () => {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const localUrl = URL.createObjectURL(file);
      img.src = localUrl;
      img.style.opacity = "1";
      const formData = new FormData();
      formData.append("file", file);
      try {
        const res = await fetch("/api/images", { method: "POST", body: formData });
        if (!res.ok) throw new Error("Upload failed: " + res.status);
        const data = await res.json();
        selectImage(data.url || "/images/" + file.name);
      } catch (err) {
        console.error("[imageField] Upload error:", err);
        selectImage("/images/" + file.name);
      }
    };
    document.body.appendChild(fileInput);
    fileInput.click();
    document.body.removeChild(fileInput);
  }

  function selectImage(path) {
    input.value = path;
    img.src = path;
    img.style.opacity = "1";
    onChange(path);
  }

  return el("div", { class: "cms-field" }, [
    el("label", {}, label),
    el("div", { class: "cms-image-picker", style: "display:flex;align-items:center;gap:8px;" }, [
      img,
      input,
      pickBtn,
      uploadBtn
    ])
  ]);
}
function eyebrowField(key, label, value, onChange) {
  return el("div", { class: "cms-field" }, [el("label", {}, label), el("div", { style: "display:flex;gap:.5rem;" }, [
    el("input", { type: "text", value: value.icon, placeholder: "fa-icon-name", style: "width:180px", oninput: e => onChange({ icon: e.target.value, label: value.label }) }),
    el("input", { type: "text", value: value.label, placeholder: "Label", style: "flex:1", oninput: e => onChange({ icon: value.icon, label: e.target.value }) }),
  ]), el("div", { class: "cms-field-hint" }, "Structured eyebrow: icon + label")]);
}
function repeaterField(key, label, arr, onChange) {
  const host = el("div", { class: "cms-field" });
  host.appendChild(el("label", {}, label + ` (${arr.length})`));
  const rep = el("div", { class: "cms-repeater" });
  arr.forEach((item, idx) => {
    const row = el("div", { class: "cms-repeater-item" }, [
      el("div", { class: "cms-repeater-controls" }, [
        el("button", { class: "cms-btn cms-btn-ghost", type: "button", onclick: () => { if (idx > 0) { [arr[idx-1],arr[idx]]=[arr[idx],arr[idx-1]]; onChange(arr); repaint(); } } }, "↑"),
        el("button", { class: "cms-btn cms-btn-ghost", type: "button", onclick: () => { if (idx < arr.length-1) { [arr[idx+1],arr[idx]]=[arr[idx],arr[idx+1]]; onChange(arr); repaint(); } } }, "↓"),
        el("button", { class: "cms-btn cms-btn-ghost", type: "button", onclick: () => { if (confirm("Remove?")) { arr.splice(idx,1); onChange(arr); repaint(); } } }, [el("i", { class: "fa fa-trash" })]),
      ]),
      fieldFor(key+"["+idx+"]", item, v => { arr[idx]=v; onChange(arr); }),
    ]);
    rep.appendChild(row);
  });
  rep.appendChild(el("button", { class: "cms-btn cms-repeater-add", type: "button", onclick: () => {
    const seed = arr.length && typeof arr[0]==="object" && !Array.isArray(arr[0]) ? Object.fromEntries(Object.keys(arr[0]).map(k=>[k,""])) : "";
    arr.push(seed); onChange(arr); repaint();
  } }, [el("i", { class: "fa fa-plus" }), " Add item"]));
  host.appendChild(rep);
  function repaint() { const next = repeaterField(key,label,arr,onChange); host.replaceWith(next); }
  return host;
}
function objectField(key, label, obj, onChange) {
  const card = el("div", { class: "cms-field" }, [el("label", {}, label)]);
  const inner = el("div", { class: "cms-repeater" });
  for (const k of Object.keys(obj)) {
    inner.appendChild(fieldFor(k, obj[k], v => { obj[k]=v; onChange(obj); }));
  }
  card.appendChild(inner);
  return card;
}
function humanize(key) {
  return key.replace(/([A-Z])/g," $1").replace(/[-_]/g," ").replace(/^./,c=>c.toUpperCase()).trim();
}
