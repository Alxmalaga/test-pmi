const express = require("express");
const path = require("path");
const { buildDiff } = require("../lib/diffEngine");
const { serialize } = require("../lib/contentStore");

function mount(ctx) {
  const r = express.Router();
  const { rootDir, store } = ctx;

  r.post("/", (req, res) => {
    const { slug, next } = req.body || {};
    if (!slug || !next) return res.status(400).json({ error: "slug and next required" });
    const abs = path.join(store.contentDir, slug + ".json");
    const nextContent = serialize(next);
    const { token, changes } = buildDiff(rootDir, [{ abs, nextContent }]);
    res.json({ token, changes });
  });

  return r;
}

module.exports = { mount };
