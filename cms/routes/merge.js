// merge.js — POST /api/merge
// Body: { destSlug, block, index, saveAsTemplate?: { name, tags, kind } }
// Builds a diff token that, when confirmed, inserts the block into the target page
// at `index`. Optionally also writes a new template entry.
//
// Response shape mirrors /api/diff: { token, changes }

const express = require("express");
const path = require("path");
const { buildDiff, serialize } = require("../lib/diffEngine");
const { makeTemplateStore } = require("../lib/templateStore");

function mount(ctx) {
  const r = express.Router();
  const { rootDir, store: pageStore } = ctx;
  const templateStore = makeTemplateStore({ rootDir });

  r.post("/", (req, res) => {
    const { destSlug, block, index, saveAsTemplate } = req.body || {};
    if (!destSlug) return res.status(400).json({ error: "destSlug required" });
    if (!block || typeof block !== "object") return res.status(400).json({ error: "block required" });

    const entry = pageStore.read(destSlug);
    if (!entry) return res.status(404).json({ error: "destination page not found: " + destSlug });

    const next = JSON.parse(JSON.stringify(entry.data));
    if (!Array.isArray(next.blocks)) next.blocks = [];
    const at = Number.isInteger(index) ? Math.max(0, Math.min(next.blocks.length, index)) : next.blocks.length;
    next.blocks.splice(at, 0, block);

    const files = [
      {
        abs: path.join(rootDir, "content", destSlug + ".json"),
        nextContent: serialize(next),
      },
    ];

    let templateWritten = null;
    if (saveAsTemplate && saveAsTemplate.name) {
      const id = templateStore.nextIdFromName(saveAsTemplate.name);
      const tplData = {
        name: saveAsTemplate.name,
        kind: saveAsTemplate.kind || "section",
        tags: saveAsTemplate.tags || [],
        blocks: [block],
      };
      // Write template synchronously (no diff staging — templates are independent).
      templateWritten = templateStore.write(id, tplData);
    }

    const { token, changes } = buildDiff(rootDir, files);
    res.json({ token, changes, insertedAt: at, templateWritten });
  });

  return r;
}

module.exports = { mount };
