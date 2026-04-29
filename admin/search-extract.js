// search-extract.js — pure extraction logic for the search index.
// Browser & Node compatible (no DOM, no fetch). Imported by search-index.js
// (browser) and by tests (Node).

const SKIP_KEYS = new Set([
  "slug", "theme", "_id", "id", "type", "thumbHash", "createdAt",
  "updatedAt", "createdFrom", "kind", "ref", "dependencies", "blockTypes",
  "blockCount",
]);

const URL_KEYS = new Set(["href", "src", "image", "bg", "heroBg", "icon", "poster"]);

let _globalCounter = 0;

export function extractRecords({ source, kind, parentId, tags = [] }) {
  const records = [];

  function makeId(fieldPath) {
    return `${kind}:${parentId}#${fieldPath || "/"}|${_globalCounter++}`;
  }

  function leafKey(fieldPath) {
    const last = fieldPath.split(".").pop() || "";
    return last.replace(/\[\d+\]$/, "");
  }

  function walk(value, fieldPath) {
    if (value == null) return;
    if (typeof value === "string") {
      const text = value.trim();
      if (!text) return;
      records.push({
        id: makeId(fieldPath),
        kind,
        parentId,
        fieldPath,
        text,
        tags,
        isUrl: URL_KEYS.has(leafKey(fieldPath)),
      });
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((v, i) => walk(v, `${fieldPath}[${i}]`));
      return;
    }
    if (typeof value === "object") {
      for (const [k, v] of Object.entries(value)) {
        if (SKIP_KEYS.has(k)) continue;
        const next = fieldPath ? `${fieldPath}.${k}` : k;
        walk(v, next);
      }
    }
  }

  walk(source, "");
  return records;
}

export const _internals = { SKIP_KEYS, URL_KEYS };
