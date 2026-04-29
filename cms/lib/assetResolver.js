// assetResolver.js — content-hash-based dedupe for imported assets.
// Only module that writes to /assets/. Sanitizer asks: "give me a local path for this URL".
//
// Behavior:
//   - data: and existing /assets/ URLs return as-is.
//   - http(s) URLs are fetched via global fetch (Node 18+) and written to /assets/images/imported/ or /assets/fonts/imported/.
//   - Identical content (sha1) is reused; same name + different content gets a -2 suffix.
//   - Images get an in-place Sharp pass via existing imagePipeline.optimize().
//   - Every imported file is recorded in /content/_imports.json.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { classifyUrl } = require("./sanitizer/assetExtract");

function sha1(buf) {
  return crypto.createHash("sha1").update(buf).digest("hex");
}

function makeAssetResolver({ rootDir, optimize = null, fetchImpl = null }) {
  const assetsDir = path.join(rootDir, "assets");
  const contentDir = path.join(rootDir, "content");
  const importsFile = path.join(contentDir, "_imports.json");

  function ensureDir(dir) {
    fs.mkdirSync(dir, { recursive: true });
  }

  function readImports() {
    if (!fs.existsSync(importsFile)) return { entries: [] };
    try {
      return JSON.parse(fs.readFileSync(importsFile, "utf8"));
    } catch {
      return { entries: [] };
    }
  }

  function writeImports(data) {
    ensureDir(contentDir);
    fs.writeFileSync(importsFile, JSON.stringify(data, null, 2) + "\n", "utf8");
  }

  function findExistingByHash(hash) {
    const idx = readImports();
    return idx.entries.find((e) => e.contentHash === hash) || null;
  }

  function recordImport(entry) {
    const idx = readImports();
    idx.entries.push(entry);
    writeImports(idx);
  }

  function resolvePath(originalUrl, kind) {
    // Absolute project paths -> already local.
    if (originalUrl.startsWith("/assets/")) return { skip: true, localPath: originalUrl };
    if (originalUrl.startsWith("data:")) return { skip: true, localPath: originalUrl };

    const subdir =
      kind === "font" || classifyUrl(originalUrl) === "font"
        ? "fonts/imported"
        : "images/imported";
    const dir = path.join(assetsDir, subdir);
    ensureDir(dir);

    // Build a safe basename.
    let basename = path.basename(originalUrl.split("?")[0].split("#")[0]) || "asset.bin";
    basename = basename.replace(/[^a-zA-Z0-9._-]/g, "_");
    return { skip: false, dir, basename, subdir };
  }

  async function fetchBuffer(url) {
    const fetcher = fetchImpl || (typeof fetch === "function" ? fetch : null);
    if (!fetcher) throw new Error("fetch unavailable — pass fetchImpl");
    const res = await fetcher(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
    const ab = await res.arrayBuffer();
    return Buffer.from(ab);
  }

  async function resolve(originalUrl, { kind = "image", sourceUrl = "" } = {}) {
    const target = resolvePath(originalUrl, kind);
    if (target.skip) return target.localPath;

    let absoluteUrl = originalUrl;
    if (/^\/\//.test(absoluteUrl)) absoluteUrl = "https:" + absoluteUrl;
    if (absoluteUrl.startsWith("/")) {
      // Project-rooted URL we don't have on disk -> can't fetch. Leave as-is.
      return originalUrl;
    }
    if (!/^https?:/.test(absoluteUrl)) {
      if (sourceUrl) {
        try {
          absoluteUrl = new URL(absoluteUrl, sourceUrl).toString();
        } catch {
          return originalUrl;
        }
      } else {
        return originalUrl;
      }
    }

    const buf = await fetchBuffer(absoluteUrl);
    const hash = sha1(buf);
    const existing = findExistingByHash(hash);
    if (existing) return existing.path;

    let outName = target.basename;
    let outAbs = path.join(target.dir, outName);
    let n = 2;
    while (fs.existsSync(outAbs)) {
      const ext = path.extname(outName);
      const base = outName.slice(0, outName.length - ext.length);
      const candidate = `${base}-${n}${ext}`;
      outAbs = path.join(target.dir, candidate);
      outName = candidate;
      n++;
    }
    fs.writeFileSync(outAbs, buf);

    if (optimize && (kind === "image" || classifyUrl(originalUrl) === "image")) {
      try {
        await optimize(outAbs);
      } catch {
        // Optimization failure is non-fatal.
      }
    }

    const projectPath = `/assets/${target.subdir}/${outName}`;
    recordImport({
      path: projectPath,
      contentHash: hash,
      sourceUrl: absoluteUrl,
      kind,
      importedAt: new Date().toISOString(),
    });
    return projectPath;
  }

  return { resolve, _readImports: readImports, _findExistingByHash: findExistingByHash };
}

module.exports = { makeAssetResolver, sha1 };
