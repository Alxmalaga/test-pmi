const express = require("express");
const path = require("path");
const fs = require("fs");
const { consumeToken, buildDiff } = require("../lib/diffEngine");
const { snapshot } = require("../lib/backup");
const { serialize } = require("../lib/contentStore");
const { newPageSeed } = require("../lib/schema");

function mount(ctx) {
  const r = express.Router();
  const { rootDir, store } = ctx;

  // ── Static pages from pages/ folder ────────────────────────────────────────
  r.get("/static", (req, res) => {
    const pagesDir = path.join(rootDir, "pages");
    const items = [];
    if (!fs.existsSync(pagesDir)) return res.json({ items });

    function walk(dir, prefix) {
      let hasIndex = false;
      let entries;
      try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        if (e.name === "index.html") hasIndex = true;
      }
      if (hasIndex) {
        const htmlPath = path.join(dir, "index.html");
        const content = fs.readFileSync(htmlPath, "utf8");
        const titleMatch = content.match(/<title>([^<]*)<\/title>/i);
        const h1Match = content.match(/<h1[^>]*>([^<]*)<\/h1>/i);
        const title = titleMatch ? titleMatch[1].trim() : (h1Match ? h1Match[1].trim() : prefix || path.basename(dir));
        const relPath = path.relative(pagesDir, dir).replace(/\\/g, "/");
        items.push({
          slug: relPath,
          title,
          path: "/pages/" + relPath + "/",
          htmlPath: "/pages/" + relPath + "/index.html",
          isStatic: true,
        });
      }
      for (const e of entries) {
        if (e.isDirectory() && !e.name.startsWith(".")) {
          walk(path.join(dir, e.name), prefix ? prefix + "/" + e.name : e.name);
        }
      }
    }
    walk(pagesDir, "");
    res.json({ items });
  });

  // ── Migrate a static page to CMS ───────────────────────────────────────────
  r.post("/migrate", (req, res) => {
    const { slug, title, description } = req.body || {};
    if (!slug) return res.status(400).json({ error: "slug required" });

    // Convert path-based slug (services/blockchain) to flat slug (services-blockchain)
    const cmsSlug = slug.replace(/\//g, "-");
    if (store.read(cmsSlug)) return res.status(409).json({ error: "slug already exists in CMS: " + cmsSlug });

    const pagesDir = path.join(rootDir, "pages");
    const htmlRel = slug + "/index.html";
    const htmlAbs = path.join(pagesDir, htmlRel);
    if (!fs.existsSync(htmlAbs)) return res.status(404).json({ error: "static page not found: " + htmlRel });

    // Read existing HTML to extract content
    const existingHtml = fs.readFileSync(htmlAbs, "utf8");
    const tMatch = existingHtml.match(/<title>([^<]*)<\/title>/i);
    const dMatch = existingHtml.match(/<meta name="description"[^>]*content="([^"]*)"/i);
    const pageTitle = title || (tMatch ? tMatch[1].trim() : cmsSlug);
    const pageDesc = description || (dMatch ? dMatch[1].trim() : "");

    // Create content JSON entry with flat slug
    const data = newPageSeed(cmsSlug, "content", { title: pageTitle, description: pageDesc });
    const jsonAbs = path.join(store.contentDir, cmsSlug + ".json");

    // Build new CMS shell HTML (replaces the hardcoded page)
    const shellHtml = buildShell(cmsSlug, pageTitle, pageDesc);

    const files = [
      { abs: jsonAbs, nextContent: serialize(data) },
      { abs: htmlAbs, nextContent: shellHtml },
    ];
    const { token, changes } = buildDiff(rootDir, files);
    res.json({ token, changes, slug: cmsSlug, title: pageTitle });
  });

  // ── Migrate ALL static pages to CMS ────────────────────────────────────────
  r.post("/migrate-all", (req, res) => {
    const pagesDir = path.join(rootDir, "pages");
    const migrated = [];
    const errors = [];

    function walk(dir, prefix) {
      let hasIndex = false;
      let entries;
      try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
      for (const e of entries) {
        if (e.name === "index.html") hasIndex = true;
      }
      if (!hasIndex) {
        for (const e of entries) {
          if (e.isDirectory() && !e.name.startsWith(".")) {
            walk(path.join(dir, e.name), prefix ? prefix + "/" + e.name : e.name);
          }
        }
        return;
      }

      const relPath = path.relative(pagesDir, dir).replace(/\\/g, "/");
      const cmsSlug = relPath.replace(/\//g, "-");

      // Skip if already in CMS
      if (store.read(cmsSlug)) {
        migrated.push({ slug: relPath, cmsSlug, status: "skipped", reason: "already in CMS" });
        return;
      }

      const htmlAbs = path.join(dir, "index.html");
      const existingHtml = fs.readFileSync(htmlAbs, "utf8");
      const tMatch = existingHtml.match(/<title>([^<]*)<\/title>/i);
      const dMatch = existingHtml.match(/<meta name="description"[^>]*content="([^"]*)"/i);
      const pageTitle = tMatch ? tMatch[1].trim() : cmsSlug;
      const pageDesc = dMatch ? dMatch[1].trim() : "";

      const data = newPageSeed(cmsSlug, "content", { title: pageTitle, description: pageDesc });
      const jsonAbs = path.join(store.contentDir, cmsSlug + ".json");
      const shellHtml = buildShell(cmsSlug, pageTitle, pageDesc);

      const files = [
        { abs: jsonAbs, nextContent: serialize(data) },
        { abs: htmlAbs, nextContent: shellHtml },
      ];
      const { token, changes } = buildDiff(rootDir, files);
      migrated.push({ slug: relPath, cmsSlug, status: "ready", token, changes });

      // Recurse into subdirectories
      for (const e of entries) {
        if (e.isDirectory() && !e.name.startsWith(".")) {
          walk(path.join(dir, e.name), prefix ? prefix + "/" + e.name : e.name);
        }
      }
    }

    walk(pagesDir, "");
    res.json({ migrated, errors, total: migrated.length });
  });

  r.get("/", (req, res) => {
    const slugs = store.list();
    const items = slugs.map((slug) => {
      const { data } = store.read(slug) || { data: {} };
      return {
        slug,
        title: data.title || slug,
        theme: data.theme || null,
        isHome: slug === "home",
      };
    });
    // Ensure home is first if it exists
    const homeIdx = items.findIndex((i) => i.isHome);
    if (homeIdx > 0) {
      const [home] = items.splice(homeIdx, 1);
      items.unshift(home);
    }
    res.json({ items });
  });

  r.get("/:slug", (req, res) => {
    const entry = store.read(req.params.slug);
    if (!entry) return res.status(404).json({ error: "not found" });
    res.setHeader("ETag", entry.etag);
    res.json(entry.data);
  });

  r.put("/:slug", (req, res) => {
    const { token } = req.body || {};
    if (!token) return res.status(400).json({ error: "missing token; call /api/diff first" });
    const entry = consumeToken(token);
    if (!entry) return res.status(409).json({ error: "token expired or invalid" });
    snapshot(rootDir, entry.files.map((f) => f.abs));
    for (const f of entry.files) {
      fs.mkdirSync(path.dirname(f.abs), { recursive: true });
      if (f.nextContent === "") {
        if (fs.existsSync(f.abs)) fs.unlinkSync(f.abs);
      } else {
        fs.writeFileSync(f.abs, f.nextContent, "utf8");
      }
    }
    res.json({ ok: true, wrote: entry.files.map((f) => path.relative(rootDir, f.abs)) });
  });

  r.post("/", (req, res) => {
    const { slug, archetype = "content", seed = {}, shellTemplate } = req.body || {};
    if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
      return res.status(400).json({ error: "invalid slug" });
    }
    if (store.read(slug)) return res.status(409).json({ error: "slug exists" });
    const data = newPageSeed(slug, archetype, seed);
    const jsonAbs = path.join(store.contentDir, slug + ".json");
    // Default shell path: /<slug>/index.html (with "-" → "/" heuristic? keep flat for now)
    const shellPath = req.body.shellPath || `/${slug}/index.html`;
    const shellAbs = path.join(rootDir, shellPath.replace(/^\//, ""));
    const title = seed.title || slug;
    const description = seed.description || "";
    const shellHtml = shellTemplate || buildShell(slug, title, description);

    const files = [
      { abs: jsonAbs, nextContent: serialize(data) },
      { abs: shellAbs, nextContent: shellHtml },
    ];
    const { token, changes } = buildDiff(rootDir, files);
    res.json({ token, changes, slug });
  });

  r.delete("/:slug", (req, res) => {
    const slug = req.params.slug;
    const jsonAbs = path.join(store.contentDir, slug + ".json");
    if (!fs.existsSync(jsonAbs)) return res.status(404).json({ error: "not found" });
    const files = [{ abs: jsonAbs, nextContent: "" }];
    const { token, changes } = buildDiff(rootDir, files);
    res.json({ token, changes });
  });

  return r;
}

function buildShell(slug, title, description) {
  return `<!doctype html><html lang="en" class="no-js"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)} | PMI Investment S.A.C</title><meta name="description" content="${escapeHtml(description)}"><link rel="canonical" href="/${slug}/"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&family=Open+Sans:wght@400;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="https://maxcdn.bootstrapcdn.com/font-awesome/4.7.0/css/font-awesome.min.css"><link rel="icon" type="image/svg+xml" href="/assets/favicon-CeCbKXcx.svg"><script type="module" crossorigin src="/assets/main-Dl5LKzL3.js"></script><link rel="stylesheet" crossorigin href="/assets/main-TS7Elbo6.css"><link rel="stylesheet" crossorigin href="/assets/reset-KCuTjGmm.css"><link rel="stylesheet" crossorigin href="/assets/content-pages-DvpS8rSE.css"><link rel="stylesheet" href="/assets/pmi-page-title.css">  <link rel="stylesheet" href="/assets/pmi-overrides.css" />  <link rel="stylesheet" href="/assets/dropdown-fix.css" />
  <script src="/assets/dropdown-nuclear.js" defer></script>
</head><body class="pmi-body pmi-content-body pmi-hero-has-image" data-content-page="${slug}"><div id="pmi-header-root"></div>

<main class="pmi-main pmi-content-main" id="pmi-content-page"></main><div id="pmi-footer"></div></body></html>
`;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}

module.exports = { mount };
