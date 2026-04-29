// search-index.js — recursive content extractor + MiniSearch-backed index.
// Sources: pages, templates, linked blocks, navigation, SEO fields.
// Index lives in sessionStorage keyed by a content version hash; rebuilt on miss.

import MiniSearch from "./vendor/minisearch.js";
import { api } from "./api.js";
import { extractRecords } from "./search-extract.js";

export { extractRecords };

const STORAGE_KEY = "pmi-cms-search-index-v1";
const VERSION_KEY = "pmi-cms-search-version-v1";

// ── MiniSearch construction ──────────────────────────────────────────────────

function buildMiniSearch(records) {
  const ms = new MiniSearch({
    fields: ["text", "fieldPath", "parentId"],
    storeFields: ["kind", "parentId", "fieldPath", "text", "tags", "isUrl"],
    searchOptions: {
      boost: { text: 3, fieldPath: 1, parentId: 1 },
      fuzzy: 0.2,
      prefix: true,
      combineWith: "AND",
    },
  });
  ms.addAll(records);
  return ms;
}

// ── Public: load + search ────────────────────────────────────────────────────

let memCache = null;

async function fetchAllSources() {
  const out = { records: [], counts: {} };

  // Pages
  const pagesList = await api.listPages().catch(() => ({ items: [] }));
  const pages = await Promise.all(
    (pagesList.items || []).map((p) => api.getPage(p.slug).catch(() => null))
  );
  out.counts.pages = 0;
  for (const page of pages.filter(Boolean)) {
    const slug = page.slug || page.id || "(unknown)";
    out.records.push(...extractRecords({ source: page, kind: "page", parentId: slug }));
    out.counts.pages++;
  }

  // Templates
  const tplList = await api.listTemplates().catch(() => ({ items: [] }));
  out.counts.templates = 0;
  for (const summary of tplList.items || []) {
    const tpl = await api.getTemplate(summary.id).catch(() => null);
    if (!tpl) continue;
    out.records.push(
      ...extractRecords({ source: tpl, kind: "template", parentId: tpl.id, tags: tpl.tags || [] })
    );
    out.counts.templates++;
  }

  // Navigation
  const nav = await api.getNav().catch(() => null);
  if (nav) {
    out.records.push(...extractRecords({ source: nav, kind: "nav", parentId: "_nav" }));
    out.counts.nav = 1;
  }

  return out;
}

function cheapHash(records) {
  // FNV-1a over total length + first/last record ids. Fast, good enough for cache key.
  const probe =
    records.length +
    "|" +
    (records[0]?.id || "") +
    "|" +
    (records[records.length - 1]?.id || "") +
    "|" +
    records.reduce((n, r) => n + r.text.length, 0);
  let h = 2166136261;
  for (let i = 0; i < probe.length; i++) {
    h ^= probe.charCodeAt(i);
    h = (h * 16777619) >>> 0;
  }
  return h.toString(16);
}

export async function loadIndex({ force = false } = {}) {
  if (!force && memCache) return memCache;

  if (!force) {
    try {
      const cachedJson = sessionStorage.getItem(STORAGE_KEY);
      const cachedVersion = sessionStorage.getItem(VERSION_KEY);
      if (cachedJson && cachedVersion) {
        const parsed = JSON.parse(cachedJson);
        const ms = MiniSearch.loadJSON(parsed.indexJson, {
          fields: ["text", "fieldPath", "parentId"],
          storeFields: ["kind", "parentId", "fieldPath", "text", "tags", "isUrl"],
        });
        memCache = { ms, counts: parsed.counts, version: cachedVersion, recordCount: parsed.recordCount };
        return memCache;
      }
    } catch {
      // fall through to rebuild
    }
  }

  const { records, counts } = await fetchAllSources();
  const ms = buildMiniSearch(records);
  const version = cheapHash(records);
  memCache = { ms, counts, version, recordCount: records.length };

  try {
    sessionStorage.setItem(VERSION_KEY, version);
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ indexJson: JSON.stringify(ms), counts, recordCount: records.length })
    );
  } catch {
    // sessionStorage full or unavailable — proceed in-memory only
  }

  return memCache;
}

export function invalidate() {
  memCache = null;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(VERSION_KEY);
  } catch {
    // ignore
  }
}

export async function search(query, { kinds = null, limit = 50 } = {}) {
  const { ms } = await loadIndex();
  const q = (query || "").trim();
  if (!q) return [];
  let hits = ms.search(q);
  if (kinds && kinds.length) {
    const set = new Set(kinds);
    hits = hits.filter((h) => set.has(h.kind));
  }
  return hits.slice(0, limit);
}

// Build a deep-link href for a hit. Strategy:
//   page  → #/page/<slug>?focus=<fieldPath>
//   template → #/templates?focus=<id>
//   nav   → #/nav?focus=<fieldPath>
export function deepLink(hit) {
  const fp = encodeURIComponent(hit.fieldPath || "");
  switch (hit.kind) {
    case "page":     return `#/page/${hit.parentId}?focus=${fp}`;
    case "template": return `#/templates?focus=${encodeURIComponent(hit.parentId)}`;
    case "linked":   return `#/linked/${hit.parentId}?focus=${fp}`;
    case "nav":      return `#/nav?focus=${fp}`;
    default:         return "#/";
  }
}
