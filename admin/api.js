// api.js — v2: added backup/history endpoints
const BASE = "http://127.0.0.1:4000";

async function request(path, opts = {}) {
  const res = await fetch(BASE + path, {
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    ...opts,
  });
  const text = await res.text();
  const body = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const err = new Error((body && body.error) || res.statusText);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return body;
}

export const api = {
  // ── Pages ──────────────────────────────────────────────────────────────────
  listPages:  () => request("/api/pages"),
  getPage:    (slug) => request("/api/pages/" + slug),
  diffPage:   (slug, next) => request("/api/diff", { method: "POST", body: JSON.stringify({ slug, next }) }),
  savePage:   (slug, token) => request("/api/pages/" + slug, { method: "PUT", body: JSON.stringify({ token }) }),
  confirm:    async (token) => {
    const out = await request("/api/confirm", { method: "POST", body: JSON.stringify({ token }) });
    try { sessionStorage.removeItem("pmi-cms-search-index-v1"); sessionStorage.removeItem("pmi-cms-search-version-v1"); } catch {}
    return out;
  },
  createPage: (slug, archetype, seed) => request("/api/pages", { method: "POST", body: JSON.stringify({ slug, archetype, seed }) }),
  deletePage: (slug) => request("/api/pages/" + slug, { method: "DELETE" }),
  listStaticPages:  () => request("/api/pages/static"),
  migrateStaticPage: (slug) => request("/api/pages/migrate", { method: "POST", body: JSON.stringify({ slug }) }),
  migrateAllStaticPages: () => request("/api/pages/migrate-all", { method: "POST" }),

  // ── Images ─────────────────────────────────────────────────────────────────
  listImages: () => request("/api/images"),
  uploadImage: async (file, subdir = "web") => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("subdir", subdir);
    const res = await fetch(BASE + "/api/images", { method: "POST", body: fd });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || res.statusText);
    return body;
  },

  // ── Navigation ─────────────────────────────────────────────────────────────
  getNav:   () => request("/api/nav"),
  diffNav:  (next) => request("/api/nav", { method: "PUT", body: JSON.stringify(next) }),

  // ── Preview ────────────────────────────────────────────────────────────────
  preview: (slug, next) => request("/api/preview", { method: "POST", body: JSON.stringify({ slug, next }) }),

  // ── Git / Publish ──────────────────────────────────────────────────────────
  gitStatus: () => request("/api/status"),
  publish:   (files, message, { dry = false } = {}) =>
    request("/api/publish", { method: "POST", body: JSON.stringify({ files, message, dry }) }),

  // ── Revision History / Backups (NEW) ───────────────────────────────────────
  // GET /api/backups/:slug → { backups: [ { id, file, timestamp } ] }
  listBackups: (slug) => request("/api/backups/" + slug),

  // GET /api/backups/:slug/:id → { content, unifiedDiff }
  getBackupDiff: (slug, id) => request("/api/backups/" + slug + "/" + encodeURIComponent(id)),

  // ── Templates Library ──────────────────────────────────────────────────────
  listTemplates:   () => request("/api/templates"),
  getTemplate:     (id) => request("/api/templates/" + id),
  createTemplate:  (body) => request("/api/templates", { method: "POST", body: JSON.stringify(body) }),
  updateTemplate:  (id, body) => request("/api/templates/" + id, { method: "PUT", body: JSON.stringify(body) }),
  deleteTemplate:  (id) => request("/api/templates/" + id, { method: "DELETE" }),
  templateRenderUrl: (id) => BASE + "/api/templates/" + id + "/render",
  templateThumbUrl:  (id) => BASE + "/api/templates/" + id + "/thumb.png",

  // ── Sandbox / Merge ────────────────────────────────────────────────────────
  sandboxUrl: (kind, id) => BASE + "/api/render-sandbox/" + kind + "/" + id,
  sanitize: (payload) => request("/api/sanitize", { method: "POST", body: JSON.stringify(payload) }),
  merge:    (payload) => request("/api/merge",    { method: "POST", body: JSON.stringify(payload) }),
};
