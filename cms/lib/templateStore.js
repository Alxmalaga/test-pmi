// templateStore.js — CRUD for /content/_templates/{id}.json
// Templates are page-shaped JSON plus metadata: id, kind ("page" | "section"),
// name, tags[], thumbHash, dependencies, createdAt, createdFrom.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ID_PATTERN = /^[a-z0-9][a-z0-9-]*[a-z0-9]$/;

function sha1(s) {
  return crypto.createHash("sha1").update(s).digest("hex");
}

function computeThumbHash(template) {
  // Hash blocks + name. Stable across CMS restarts.
  const payload = JSON.stringify({
    name: template.name || "",
    blocks: template.blocks || [],
  });
  return sha1(payload).slice(0, 16);
}

function makeTemplateStore({ rootDir }) {
  const templatesDir = path.join(rootDir, "content", "_templates");
  const thumbsDir = path.join(rootDir, "content", "_thumbs");

  function ensureDirs() {
    fs.mkdirSync(templatesDir, { recursive: true });
    fs.mkdirSync(thumbsDir, { recursive: true });
  }

  function idPath(id) {
    if (!ID_PATTERN.test(id)) throw new Error("invalid template id: " + id);
    return path.join(templatesDir, id + ".json");
  }

  function list() {
    if (!fs.existsSync(templatesDir)) return [];
    return fs
      .readdirSync(templatesDir)
      .filter((f) => f.endsWith(".json"))
      .map((f) => {
        const raw = fs.readFileSync(path.join(templatesDir, f), "utf8");
        try {
          const data = JSON.parse(raw);
          return summarize(data);
        } catch {
          return null;
        }
      })
      .filter(Boolean)
      .sort((a, b) => (a.name || a.id).localeCompare(b.name || b.id));
  }

  function summarize(data) {
    const blockCount = Array.isArray(data.blocks) ? data.blocks.length : 0;
    return {
      id: data.id,
      kind: data.kind || "section",
      name: data.name || data.id,
      tags: data.tags || [],
      thumbHash: data.thumbHash || computeThumbHash(data),
      blockCount,
      blockTypes: (data.blocks || []).map((b) => b.type).slice(0, 8),
      createdAt: data.createdAt,
      createdFrom: data.createdFrom || null,
      dependencies: data.dependencies || { images: [], css: [], fonts: [] },
    };
  }

  function read(id) {
    const file = idPath(id);
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, "utf8"));
  }

  function write(id, data) {
    ensureDirs();
    const file = idPath(id);
    const enriched = {
      ...data,
      id,
      kind: data.kind || "section",
      tags: data.tags || [],
      blocks: data.blocks || [],
      createdAt: data.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    enriched.thumbHash = computeThumbHash(enriched);
    fs.writeFileSync(file, JSON.stringify(enriched, null, 2) + "\n", "utf8");
    return enriched;
  }

  function remove(id) {
    const file = idPath(id);
    if (fs.existsSync(file)) fs.unlinkSync(file);
    // Garbage-collect thumbnails on best-effort basis.
    try {
      const remainingHashes = new Set(list().map((t) => t.thumbHash));
      for (const f of fs.readdirSync(thumbsDir)) {
        const hash = f.replace(/\.png$/, "");
        if (!remainingHashes.has(hash)) {
          fs.unlinkSync(path.join(thumbsDir, f));
        }
      }
    } catch {
      // best-effort
    }
  }

  function exists(id) {
    return fs.existsSync(idPath(id));
  }

  function nextIdFromName(name) {
    const base = (name || "template")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "template";
    let candidate = base;
    let n = 2;
    while (exists(candidate)) {
      candidate = `${base}-${n}`;
      n++;
    }
    return candidate;
  }

  function thumbPath(thumbHash) {
    if (!/^[a-f0-9]+$/.test(thumbHash)) throw new Error("invalid thumbHash");
    return path.join(thumbsDir, thumbHash + ".png");
  }

  return {
    list,
    read,
    write,
    remove,
    exists,
    summarize,
    nextIdFromName,
    thumbPath,
    templatesDir,
    thumbsDir,
  };
}

module.exports = { makeTemplateStore, computeThumbHash, ID_PATTERN };
