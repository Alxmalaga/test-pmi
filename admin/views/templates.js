// templates.js — Templates Library gallery (Pinterest-style grid).
// Cards show iframe thumbnails by default; PNG snapshot is fetched lazily
// on detail open and used as a poster afterwards.

import { api } from "../api.js";
import { toast, showPrompt } from "../ui.js";

let state = {
  items: [],
  filter: "all",          // "all" | "page" | "section"
  tag: null,              // tag chip filter
  query: "",
  selectedId: null,
};

export async function render(main) {
  state.items = (await api.listTemplates()).items;
  main.innerHTML = "";
  main.appendChild(buildShell());
  refreshGrid();
}

function buildShell() {
  const wrap = document.createElement("div");
  wrap.className = "tpl-wrap";
  wrap.innerHTML = `
    <style>
      .tpl-wrap { padding: 1rem 1.25rem; }
      .tpl-head { display: flex; gap: .75rem; align-items: center; margin-bottom: 1rem; flex-wrap: wrap; }
      .tpl-head h1 { margin: 0; font-size: 1.25rem; }
      .tpl-search { flex: 1; min-width: 260px; padding: .55rem .75rem; border: 1px solid #d4d4d8; border-radius: 6px; }
      .tpl-kind { display: inline-flex; gap: 4px; background: #f4f4f5; padding: 3px; border-radius: 6px; }
      .tpl-kind button { background: transparent; border: 0; padding: 4px 10px; border-radius: 4px; cursor: pointer; font: inherit; }
      .tpl-kind button.is-active { background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.06); }
      .tpl-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 1rem; }
      .tpl-tag { padding: 2px 10px; border-radius: 12px; background: #f4f4f5; cursor: pointer; font-size: .8rem; border: 1px solid transparent; }
      .tpl-tag.is-active { background: #e0e7ff; border-color: #6366f1; color: #312e81; }
      .tpl-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 1rem; }
      .tpl-card { background: #fff; border: 1px solid #e4e4e7; border-radius: 8px; overflow: hidden; cursor: pointer; transition: transform .12s, box-shadow .12s; }
      .tpl-card:hover { transform: translateY(-2px); box-shadow: 0 6px 18px rgba(0,0,0,.08); border-color: #c7d2fe; }
      .tpl-thumb { width: 100%; aspect-ratio: 4/3; background: #fafafa; position: relative; overflow: hidden; }
      .tpl-thumb iframe { width: 400%; height: 400%; transform: scale(0.25); transform-origin: top left; border: 0; pointer-events: none; }
      .tpl-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .tpl-meta { padding: .75rem; }
      .tpl-name { font-weight: 600; font-size: .9rem; color: #18181b; margin-bottom: .25rem; }
      .tpl-sub { font-size: .75rem; color: #71717a; display: flex; gap: 6px; flex-wrap: wrap; }
      .tpl-sub span { padding: 1px 6px; background: #f4f4f5; border-radius: 4px; }
      .tpl-empty { padding: 4rem 1rem; text-align: center; color: #71717a; border: 2px dashed #e4e4e7; border-radius: 8px; }
      .tpl-drawer { position: fixed; top: 0; right: 0; bottom: 0; width: min(720px, 90vw); background: #fff; box-shadow: -4px 0 24px rgba(0,0,0,.1); z-index: 50; display: flex; flex-direction: column; transform: translateX(100%); transition: transform .2s; }
      .tpl-drawer.is-open { transform: translateX(0); }
      .tpl-drawer-head { padding: 1rem 1.25rem; border-bottom: 1px solid #e4e4e7; display: flex; gap: .75rem; align-items: center; }
      .tpl-drawer-head h2 { margin: 0; font-size: 1.05rem; flex: 1; }
      .tpl-drawer-body { flex: 1; overflow: auto; padding: 0; display: flex; flex-direction: column; }
      .tpl-drawer-preview { background: #fafafa; border-bottom: 1px solid #e4e4e7; height: 50%; min-height: 280px; display: flex; align-items: center; justify-content: center; }
      .tpl-drawer-preview iframe { width: 100%; height: 100%; border: 0; background: #fff; }
      .tpl-drawer-info { padding: 1rem 1.25rem; }
      .tpl-drawer-info dt { font-size: .75rem; color: #71717a; text-transform: uppercase; letter-spacing: .05em; margin-top: .75rem; }
      .tpl-drawer-info dd { margin: 0; font-size: .9rem; }
      .tpl-drawer-info code { background: #f4f4f5; padding: 1px 4px; border-radius: 3px; font-size: .8rem; }
      .tpl-drawer-foot { border-top: 1px solid #e4e4e7; padding: .75rem 1.25rem; display: flex; gap: .5rem; }
      .tpl-btn { padding: .55rem .9rem; border: 1px solid #d4d4d8; background: #fff; border-radius: 6px; font: inherit; cursor: pointer; }
      .tpl-btn-primary { background: #4f46e5; color: #fff; border-color: #4f46e5; }
      .tpl-btn-danger { background: #fff; color: #b91c1c; border-color: #fecaca; }
    </style>
    <div class="tpl-head">
      <h1><i class="fa fa-th"></i> Templates Library</h1>
      <input type="search" class="tpl-search" placeholder="Search templates by name, tag, content…">
      <div class="tpl-kind">
        <button data-kind="all" class="is-active">All</button>
        <button data-kind="page">Pages</button>
        <button data-kind="section">Sections</button>
      </div>
      <button class="tpl-btn tpl-btn-primary" id="tpl-new"><i class="fa fa-plus"></i> New from page</button>
    </div>
    <div class="tpl-tags" id="tpl-tags"></div>
    <div class="tpl-grid" id="tpl-grid"></div>
  `;

  wrap.querySelector(".tpl-search").addEventListener("input", (e) => {
    state.query = e.target.value.trim().toLowerCase();
    refreshGrid();
  });
  wrap.querySelectorAll(".tpl-kind button").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.filter = btn.dataset.kind;
      wrap.querySelectorAll(".tpl-kind button").forEach((b) => b.classList.toggle("is-active", b === btn));
      refreshGrid();
    });
  });
  wrap.querySelector("#tpl-new").addEventListener("click", openNewFromPageDialog);
  return wrap;
}

function refreshGrid() {
  const grid = document.getElementById("tpl-grid");
  const tagBar = document.getElementById("tpl-tags");
  if (!grid) return;

  const tags = new Map();
  for (const t of state.items) for (const tag of t.tags || []) tags.set(tag, (tags.get(tag) || 0) + 1);
  tagBar.innerHTML = "";
  if (tags.size) {
    const all = mkTag("all", "All", state.tag === null);
    all.addEventListener("click", () => { state.tag = null; refreshGrid(); });
    tagBar.appendChild(all);
    for (const [tag, count] of [...tags].sort()) {
      const el = mkTag(tag, `${tag} · ${count}`, state.tag === tag);
      el.addEventListener("click", () => { state.tag = (state.tag === tag) ? null : tag; refreshGrid(); });
      tagBar.appendChild(el);
    }
  }

  const filtered = state.items.filter((t) => {
    if (state.filter !== "all" && t.kind !== state.filter) return false;
    if (state.tag && !(t.tags || []).includes(state.tag)) return false;
    if (state.query) {
      const hay = [t.name, t.id, ...(t.tags || []), ...(t.blockTypes || [])].join(" ").toLowerCase();
      if (!hay.includes(state.query)) return false;
    }
    return true;
  });

  grid.innerHTML = "";
  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "tpl-empty";
    empty.innerHTML = `<i class="fa fa-folder-open-o" style="font-size:2rem;opacity:.4"></i><p>No templates match. ${state.items.length === 0 ? "Click <strong>New from page</strong> to create the first one." : ""}</p>`;
    grid.appendChild(empty);
    return;
  }

  for (const t of filtered) grid.appendChild(buildCard(t));
}

function mkTag(value, label, active) {
  const el = document.createElement("button");
  el.className = "tpl-tag" + (active ? " is-active" : "");
  el.dataset.tag = value;
  el.textContent = label;
  return el;
}

function buildCard(tpl) {
  const card = document.createElement("div");
  card.className = "tpl-card";
  const renderUrl = api.templateRenderUrl(tpl.id);
  const thumbUrl = api.templateThumbUrl(tpl.id);
  card.innerHTML = `
    <div class="tpl-thumb">
      <iframe src="${renderUrl}" loading="lazy" title="${escapeAttr(tpl.name)} preview"></iframe>
    </div>
    <div class="tpl-meta">
      <div class="tpl-name">${escapeHtml(tpl.name)}</div>
      <div class="tpl-sub">
        <span>${tpl.kind}</span>
        <span>${tpl.blockCount} block${tpl.blockCount === 1 ? "" : "s"}</span>
        ${(tpl.tags || []).slice(0, 3).map((t) => `<span>#${escapeHtml(t)}</span>`).join("")}
      </div>
    </div>
  `;
  card.addEventListener("click", () => openDrawer(tpl, thumbUrl, renderUrl));
  return card;
}

async function openDrawer(tplSummary, thumbUrl, renderUrl) {
  const data = await api.getTemplate(tplSummary.id);
  document.querySelectorAll(".tpl-drawer").forEach((d) => d.remove());
  const drawer = document.createElement("aside");
  drawer.className = "tpl-drawer";
  drawer.innerHTML = `
    <div class="tpl-drawer-head">
      <h2>${escapeHtml(data.name)}</h2>
      <button class="tpl-btn" id="tpl-close">Close</button>
    </div>
    <div class="tpl-drawer-body">
      <div class="tpl-drawer-preview">
        <iframe src="${renderUrl}"></iframe>
      </div>
      <div class="tpl-drawer-info">
        <dl>
          <dt>ID</dt><dd><code>${escapeHtml(data.id)}</code></dd>
          <dt>Kind</dt><dd>${escapeHtml(data.kind)}</dd>
          <dt>Blocks</dt><dd>${(data.blocks || []).map((b) => `<code>${escapeHtml(b.type)}</code>`).join(" ") || "<em>(none)</em>"}</dd>
          <dt>Tags</dt><dd>${(data.tags || []).map((t) => `<code>#${escapeHtml(t)}</code>`).join(" ") || "<em>—</em>"}</dd>
          ${data.createdFrom ? `<dt>Created from</dt><dd><a href="#/page/${escapeAttr(data.createdFrom)}">${escapeHtml(data.createdFrom)}</a></dd>` : ""}
          <dt>Created</dt><dd>${escapeHtml(data.createdAt || "—")}</dd>
        </dl>
      </div>
    </div>
    <div class="tpl-drawer-foot">
      <button class="tpl-btn" id="tpl-snapshot"><i class="fa fa-camera"></i> Cache PNG snapshot</button>
      <button class="tpl-btn tpl-btn-danger" id="tpl-del"><i class="fa fa-trash"></i> Delete</button>
      <span style="flex:1"></span>
      <button class="tpl-btn tpl-btn-primary" id="tpl-insert">Insert into page…</button>
    </div>
  `;
  document.body.appendChild(drawer);
  requestAnimationFrame(() => drawer.classList.add("is-open"));

  drawer.querySelector("#tpl-close").addEventListener("click", () => drawer.remove());
  drawer.querySelector("#tpl-snapshot").addEventListener("click", async (e) => {
    e.target.disabled = true;
    e.target.textContent = "Rendering…";
    try {
      const res = await fetch(thumbUrl, { cache: "no-store" });
      if (res.status === 503) {
        toast("Puppeteer not installed — iframe thumbnails will be used.", { error: true });
      } else if (!res.ok) {
        throw new Error("snapshot failed: " + res.status);
      } else {
        toast("Snapshot cached.");
      }
    } catch (err) {
      toast(err.message, { error: true });
    } finally {
      e.target.disabled = false;
      e.target.innerHTML = '<i class="fa fa-camera"></i> Cache PNG snapshot';
    }
  });
  drawer.querySelector("#tpl-del").addEventListener("click", async () => {
    if (!confirm(`Delete template "${data.name}"? This cannot be undone.`)) return;
    await api.deleteTemplate(data.id);
    drawer.remove();
    toast("Template deleted.");
    state.items = (await api.listTemplates()).items;
    refreshGrid();
  });
  drawer.querySelector("#tpl-insert").addEventListener("click", () => {
    location.hash = "/merge?template=" + encodeURIComponent(data.id);
  });
}

async function openNewFromPageDialog() {
  const pages = await api.listPages();
  const slugList = pages.items.map((p) => "  • " + p.slug).join("\n");
  const slug = await showPrompt("Page slug to package as a template:\n" + slugList);
  if (!slug) return;
  const name = await showPrompt("Template name:", slug);
  if (!name) return;
  const tagsStr = await showPrompt("Tags (comma-separated, optional):", "");
  const tags = (tagsStr || "").split(",").map((t) => t.trim()).filter(Boolean);
  try {
    await api.createTemplate({ fromPage: slug, name, tags, kind: "page" });
    toast("Template created.");
    state.items = (await api.listTemplates()).items;
    refreshGrid();
  } catch (err) {
    toast(err.message, { error: true });
  }
}

function escapeHtml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}
function escapeAttr(s) { return escapeHtml(s); }
