const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const KEY_ORDER = [
  "theme",
  "title",
  "heroBg",
  "eyebrow",
  "intro",
  "description",
  "glanceTitle",
  "glance",
  "spotlight",
  "actions",
  "sections",
  "conversion",
  "cta",
  "finalCta",
];

function orderKeys(obj) {
  if (Array.isArray(obj)) return obj.map(orderKeys);
  if (!obj || typeof obj !== "object") return obj;
  const ordered = {};
  const seen = new Set();
  for (const k of KEY_ORDER) {
    if (k in obj) {
      ordered[k] = orderKeys(obj[k]);
      seen.add(k);
    }
  }
  const rest = Object.keys(obj)
    .filter((k) => !seen.has(k))
    .sort();
  for (const k of rest) ordered[k] = orderKeys(obj[k]);
  return ordered;
}

function serialize(data) {
  return JSON.stringify(orderKeys(data), null, 2) + "\n";
}

function etagFor(buf) {
  return '"' + crypto.createHash("sha1").update(buf).digest("hex") + '"';
}

function makeStore(rootDir) {
  const contentDir = path.join(rootDir, "content");

  function slugPath(slug) {
    if (!/^[a-z0-9-]+$/.test(slug)) throw new Error("invalid slug: " + slug);
    return path.join(contentDir, slug + ".json");
  }

  function list() {
    if (!fs.existsSync(contentDir)) return [];
    return fs
      .readdirSync(contentDir)
      .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
      .map((f) => f.replace(/\.json$/, ""))
      .sort();
  }

  function read(slug) {
    const file = slugPath(slug);
    if (!fs.existsSync(file)) return null;
    const raw = fs.readFileSync(file, "utf8");
    return { data: JSON.parse(raw), etag: etagFor(raw) };
  }

  function write(slug, data) {
    const file = slugPath(slug);
    fs.writeFileSync(file, serialize(data), "utf8");
  }

  function remove(slug) {
    const file = slugPath(slug);
    if (fs.existsSync(file)) fs.unlinkSync(file);
  }

  function readNav() {
    const file = path.join(contentDir, "_nav.json");
    if (!fs.existsSync(file)) return null;
    const raw = fs.readFileSync(file, "utf8");
    return { data: JSON.parse(raw), etag: etagFor(raw) };
  }

  function writeNav(data) {
    const file = path.join(contentDir, "_nav.json");
    fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n", "utf8");
  }

  return { list, read, write, remove, readNav, writeNav, serialize, contentDir };
}

module.exports = { makeStore, serialize, orderKeys, etagFor };
