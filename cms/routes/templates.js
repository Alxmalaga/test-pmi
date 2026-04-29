// templates.js — REST routes for the Templates Library.
// GET    /            list summaries
// GET    /:id         full template
// POST   /            create (from page | from inline blocks)
// PUT    /:id         update
// DELETE /:id         remove (with thumbnail GC)
// GET    /:id/render  sandboxed HTML doc (for iframe + Puppeteer)
// GET    /:id/thumb.png  cached PNG (Puppeteer on miss; falls back to 404 if unavailable)

const express = require("express");
const fs = require("fs");
const { makeTemplateStore } = require("../lib/templateStore");
const { makeThumbnailService } = require("../lib/thumbnailService");
const { renderSandboxDocument } = require("../lib/templateRender");

function mount(ctx) {
  const r = express.Router();
  const { rootDir, store: pageStore } = ctx;
  const templateStore = makeTemplateStore({ rootDir });
  const thumbnailService = makeThumbnailService({ templateStore });

  r.get("/", (req, res) => {
    res.json({ items: templateStore.list() });
  });

  r.get("/:id", (req, res) => {
    const data = templateStore.read(req.params.id);
    if (!data) return res.status(404).json({ error: "not found" });
    res.json(data);
  });

  // Create — three sources:
  //   { fromPage: "<slug>" }              — copy a CMS page into a template
  //   { fromBlocks: [...], name: ... }    — package an arbitrary block array
  //   { fromBlock: {...}, name: ... }     — single-block (section) template
  r.post("/", (req, res) => {
    const body = req.body || {};
    const name = (body.name || "").trim();
    let blocks;
    let kind = body.kind || "section";
    let createdFrom = null;
    let seedTitle = name;

    if (body.fromPage) {
      const page = pageStore.read(body.fromPage);
      if (!page) return res.status(404).json({ error: "page not found: " + body.fromPage });
      blocks = page.data.blocks || [];
      kind = body.kind || "page";
      createdFrom = body.fromPage;
      seedTitle = name || page.data.title || body.fromPage;
    } else if (body.fromBlock) {
      blocks = [body.fromBlock];
      kind = "section";
    } else if (Array.isArray(body.fromBlocks)) {
      blocks = body.fromBlocks;
    } else {
      return res.status(400).json({ error: "must provide fromPage, fromBlock, or fromBlocks" });
    }

    if (!seedTitle) return res.status(400).json({ error: "name required" });
    const id = templateStore.nextIdFromName(seedTitle);
    const written = templateStore.write(id, {
      name: seedTitle,
      kind,
      tags: Array.isArray(body.tags) ? body.tags : [],
      blocks,
      createdFrom,
      dependencies: body.dependencies || { images: [], css: [], fonts: [] },
    });
    res.status(201).json(written);
  });

  r.put("/:id", (req, res) => {
    if (!templateStore.exists(req.params.id)) return res.status(404).json({ error: "not found" });
    const existing = templateStore.read(req.params.id);
    const merged = { ...existing, ...req.body, id: existing.id };
    const written = templateStore.write(existing.id, merged);
    res.json(written);
  });

  r.delete("/:id", (req, res) => {
    if (!templateStore.exists(req.params.id)) return res.status(404).json({ error: "not found" });
    templateStore.remove(req.params.id);
    res.json({ ok: true });
  });

  // Sandboxed HTML for iframe preview. Same doc Puppeteer renders.
  r.get("/:id/render", (req, res) => {
    const data = templateStore.read(req.params.id);
    if (!data) return res.status(404).send("not found");
    const html = renderSandboxDocument({ template: data });
    res.set("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });

  // PNG thumbnail. Cache by thumbHash. Lazy Puppeteer.
  r.get("/:id/thumb.png", async (req, res) => {
    const data = templateStore.read(req.params.id);
    if (!data) return res.status(404).end();
    const thumbHash = data.thumbHash || templateStore.summarize(data).thumbHash;
    const out = templateStore.thumbPath(thumbHash);
    if (fs.existsSync(out)) {
      res.set("Content-Type", "image/png");
      res.set("Cache-Control", "public, max-age=31536000, immutable");
      return fs.createReadStream(out).pipe(res);
    }
    if (!thumbnailService.isAvailable()) {
      return res.status(503).json({ error: "puppeteer-unavailable", thumbHash });
    }
    try {
      const html = renderSandboxDocument({ template: { ...data, thumbHash } });
      await thumbnailService.thumbnailFor({ ...data, thumbHash }, html);
      res.set("Content-Type", "image/png");
      res.set("Cache-Control", "public, max-age=31536000, immutable");
      fs.createReadStream(out).pipe(res);
    } catch (err) {
      res.status(500).json({ error: err.message || "thumb-failed" });
    }
  });

  // Expose the underlying store for in-process callers (e.g. /api/render-sandbox).
  r._templateStore = templateStore;
  return r;
}

module.exports = { mount };
