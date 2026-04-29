// page-editor.js — v2: Fields | Blocks | SEO | Languages + AI Generator + Keyboard shortcuts
// New vs v1:
//   - 4 tabs: Fields, Blocks, SEO, Languages
//   - AI "✨" button on every text/textarea field
//   - Ctrl+S → Save, Ctrl+P → Preview
//   - Revision history link

import { api } from "../api.js";
import { el, showDiff, toast } from "../ui.js";
import { renderBlockBuilder } from "./block-builder.js";
import { renderSEOPanel } from "../seo-panel.js";
import { renderI18nPanel } from "../i18n-panel.js";
import { attachAIButton } from "../ai-generator.js";

export async function render(main, slug) {
  main.innerHTML = "";
  const data = await api.getPage(slug);
  const draftKey = "cms:draft:" + slug;
  const saved = localStorage.getItem(draftKey);
  let state = saved ? JSON.parse(saved) : JSON.parse(JSON.stringify(data));
  if (!Array.isArray(state.blocks)) state.blocks = [];
  if (!state.seo) state.seo = {};
  if (!state.i18n) state.i18n = {};

  // ── Keyboard shortcuts ────────────────────────────────────────────────────
  const kbHandler = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); save(); }
    if ((e.ctrlKey || e.metaKey) && e.key === "p") { e.preventDefault(); refreshPreview(true); }
  };
  document.addEventListener("keydown", kbHandler);
  // Cleanup when navigating away
  const origHashChange = window.onhashchange;
  window.onhashchange = (...args) => {
    document.removeEventListener("keydown", kbHandler);
    if (origHashChange) origHashChange(...args);
  };

  // ── Toolbar ───────────────────────────────────────────────────────────────
  const bar = el("div", { class: "cms-editor-bar" }, [
    el("a", { class: "cms-btn cms-btn-ghost", href: "#/pages" }, [el("i", { class: "fa fa-arrow-left" }), " Pages"]),
    el("strong", {}, slug),
    el("a", { class: "cms-btn cms-btn-ghost", href: "#/history/" + slug, title: "Revision history" }, [el("i", { class: "fa fa-history" })]),
    el("span", { class: "cms-spacer" }),
    el("span", { class: "cms-note", style: "font-size:.75rem;margin:0;" }, "Ctrl+S save · Ctrl+P preview"),
    el("button", { class: "cms-btn", onclick: () => refreshPreview(true) }, [el("i", { class: "fa fa-refresh" }), " Preview"]),
    el("button", { class: "cms-btn", onclick: revert }, [el("i", { class: "fa fa-undo" }), " Revert"]),
    el("button", { class: "cms-btn cms-btn-primary", onclick: save }, [el("i", { class: "fa fa-save" }), " Save…"]),
  ]);
  main.appendChild(bar);

  // ── Editor layout ─────────────────────────────────────────────────────────
  const editorWrap = el("div", { class: "cms-editor" });
  const formCol = el("div", { class: "cms-form-col" });

  // ── Tab bar (4 tabs) ──────────────────────────────────────────────────────
  const tabDefs = [
    { id: "fields",    icon: "fa-list",     label: "Fields" },
    { id: "blocks",    icon: "fa-cubes",    label: "Blocks" },
    { id: "seo",       icon: "fa-search",   label: "SEO" },
    { id: "languages", icon: "fa-language", label: "Languages" },
  ];
  const tabBar = el("div", { class: "bb-tab-bar" });
  const tabBtns = {};
  const tabPanels = {};

  tabDefs.forEach(({ id, icon, label }) => {
    const btn = el("button", { class: "bb-tab" + (id === "fields" ? " is-active" : ""), onclick: () => switchTab(id) }, [
      el("i", { class: "fa " + icon }), " " + label,
    ]);
    tabBtns[id] = btn;
    tabBar.appendChild(btn);
    const panel = el("div", { id: "pe-panel-" + id, style: id !== "fields" ? "display:none;" : "" });
    tabPanels[id] = panel;
    formCol.appendChild(panel);
  });

  formCol.insertBefore(tabBar, formCol.firstChild);

  // ── Preview column ────────────────────────────────────────────────────────
  const previewCol = el("div", { class: "cms-preview-col" }, [
    el("div", { class: "cms-preview-head" }, [
      el("span", {}, "Preview (draft)"),
      el("a", { id: "cms-preview-openlink", href: "#", target: "_blank", rel: "noopener" }, "open in new tab"),
    ]),
    el("iframe", { class: "cms-preview-frame", id: "cms-preview-frame" }),
  ]);
  editorWrap.appendChild(formCol);
  editorWrap.appendChild(previewCol);
  main.appendChild(editorWrap);

  // ── Tab switching ─────────────────────────────────────────────────────────
  function switchTab(id) {
    Object.entries(tabBtns).forEach(([tid, btn]) => btn.classList.toggle("is-active", tid === id));
    Object.entries(tabPanels).forEach(([tid, panel]) => { panel.style.display = tid === id ? "" : "none"; });

    // Lazy-render panels on first open
    if (id === "seo" && !tabPanels.seo._rendered) {
      renderSEOPanel(tabPanels.seo, state, persistDraft);
      tabPanels.seo._rendered = true;
    }
    if (id === "languages" && !tabPanels.languages._rendered) {
      renderI18nPanel(tabPanels.languages, state, persistDraft);
      tabPanels.languages._rendered = true;
    }
  }

  // ── Fields tab ────────────────────────────────────────────────────────────
  renderForm();

  // ── Blocks tab ────────────────────────────────────────────────────────────
  const pageContext = state.title || state.description || slug;
  const blocksPanel = tabPanels.blocks;
  const blockCount = () => state.blocks.length;

  const builderApi = renderBlockBuilder(blocksPanel, state.blocks, {
    onChange: (blocks) => {
      state.blocks = blocks;
      // Update tab label count
      tabBtns.blocks.innerHTML = "";
      tabBtns.blocks.appendChild(el("i", { class: "fa fa-cubes" }));
      tabBtns.blocks.appendChild(document.createTextNode(" Blocks" + (blocks.length ? ` (${blocks.length})` : "")));
      persistDraft();
    },
  });

  // Update blocks tab label with initial count
  if (state.blocks.length) {
    tabBtns.blocks.innerHTML = "";
    tabBtns.blocks.appendChild(el("i", { class: "fa fa-cubes" }));
    tabBtns.blocks.appendChild(document.createTextNode(` Blocks (${state.blocks.length})`));
  }

  refreshPreview();

  // ── Field form ────────────────────────────────────────────────────────────
  function renderForm() {
    const panel = tabPanels.fields;
    panel.innerHTML = "";
    for (const key of Object.keys(state)) {
      if (["blocks", "seo", "i18n"].includes(key)) continue;
      const fieldEl = fieldFor(key, state[key], (v) => set(key, v));
      // Attach AI button to text/textarea fields
      if (typeof state[key] === "string") {
        attachAIButton(fieldEl, key, pageContext, (text) => {
          set(key, text);
          renderForm(); // re-render to show new value
        });
      }
      panel.appendChild(fieldEl);
    }
    const stdMissing = ["theme", "title", "heroBg", "eyebrow", "intro", "description"].filter(k => !(k in state));
    if (stdMissing.length) {
      const add = el("select", {
        onchange: (e) => { if (!e.target.value) return; state[e.target.value] = ""; persistDraft(); renderForm(); },
      }, [el("option", { value: "" }, "Add field…"), ...stdMissing.map(k => el("option", { value: k }, k))]);
      panel.appendChild(el("div", { class: "cms-field" }, [add]));
    }
  }

  function set(key, value) { state[key] = value; persistDraft(); }

  function persistDraft() {
    localStorage.setItem(draftKey, JSON.stringify(state));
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
      if (force || iframe.src !== full) iframe.src = full;
      else iframe.contentWindow?.location.reload();
      document.getElementById("cms-preview-openlink").href = full;
    } catch (err) {
      toast("Preview failed: " + err.message, { error: true });
    }
  }

  function revert() {
    if (!confirm("Discard draft and restore last saved version?")) return;
    localStorage.removeItem(draftKey);
    state = JSON.parse(JSON.stringify(data));
    if (!Array.isArray(state.blocks)) state.blocks = [];
    if (!state.seo) state.seo = {};
    if (!state.i18n) state.i18n = {};
    builderApi.setBlocks(state.blocks);
    renderForm();
    // Reset lazy panels
    tabPanels.seo._rendered = false;
    tabPanels.seo.innerHTML = "";
    tabPanels.languages._rendered = false;
    tabPanels.languages.innerHTML = "";
    refreshPreview(true);
  }

  async function save() {
    try {
      const { token, changes } = await api.diffPage(slug, state);
      const ok = await showDiff("Review changes — " + slug, changes);
      if (!ok) return;
      await api.savePage(slug, token);
      localStorage.removeItem(draftKey);
      toast("Saved ✓");
    } catch (err) {
      toast("Save failed: " + err.message, { error: true });
    }
  }
}

// ── Field renderers (same as original + unchanged) ────────────────────────────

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
  return el("div", { class: "cms-field" }, [el("label", {}, label), el("div", { class: "cms-image-picker" }, [
    el("img", { class: "cms-image-picker-preview", src: value || "", alt: "", onerror: e => (e.target.style.opacity = "0") }),
    el("input", { type: "text", value, oninput: e => onChange(e.target.value), style: "flex:1" }),
  ])]);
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
        el("button", { class: "cms-btn cms-btn-ghost", type: "button", onclick: () => { if (idx > 0) { [arr[idx-1], arr[idx]] = [arr[idx], arr[idx-1]]; onChange(arr); repaint(); } } }, "↑"),
        el("button", { class: "cms-btn cms-btn-ghost", type: "button", onclick: () => { if (idx < arr.length-1) { [arr[idx+1], arr[idx]] = [arr[idx], arr[idx+1]]; onChange(arr); repaint(); } } }, "↓"),
        el("button", { class: "cms-btn cms-btn-ghost", type: "button", onclick: () => { if (confirm("Remove?")) { arr.splice(idx, 1); onChange(arr); repaint(); } } }, [el("i", { class: "fa fa-trash" })]),
      ]),
      fieldFor(key + "[" + idx + "]", item, v => { arr[idx] = v; onChange(arr); }),
    ]);
    rep.appendChild(row);
  });
  rep.appendChild(el("button", { class: "cms-btn cms-repeater-add", type: "button", onclick: () => {
    const seed = arr.length && typeof arr[0] === "object" && !Array.isArray(arr[0]) ? Object.fromEntries(Object.keys(arr[0]).map(k => [k, ""])) : "";
    arr.push(seed); onChange(arr); repaint();
  } }, [el("i", { class: "fa fa-plus" }), " Add item"]));
  host.appendChild(rep);
  function repaint() { const next = repeaterField(key, label, arr, onChange); host.replaceWith(next); }
  return host;
}
function objectField(key, label, obj, onChange) {
  const card = el("div", { class: "cms-field" }, [el("label", {}, label)]);
  const inner = el("div", { class: "cms-repeater" });
  for (const k of Object.keys(obj)) {
    inner.appendChild(fieldFor(k, obj[k], v => { obj[k] = v; onChange(obj); }));
  }
  card.appendChild(inner);
  return card;
}
function humanize(key) {
  return key.replace(/([A-Z])/g, " $1").replace(/[-_]/g, " ").replace(/^./, c => c.toUpperCase()).trim();
}
