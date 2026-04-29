const express = require("express");
const path = require("path");
const fs = require("fs");
const { buildDiff } = require("../lib/diffEngine");
const { rewriteHeader, seedNavFromHeader } = require("../lib/headerRewriter");

function mount(ctx) {
  const r = express.Router();
  const { rootDir, store } = ctx;

  r.get("/", (req, res) => {
    let entry = store.readNav();
    if (!entry) {
      const seeded = seedNavFromHeader(rootDir);
      store.writeNav(seeded);
      entry = store.readNav();
    }
    res.setHeader("ETag", entry.etag);
    res.json(entry.data);
  });

  r.put("/", (req, res) => {
    const next = req.body;
    if (!next || !Array.isArray(next.items)) {
      return res.status(400).json({ error: "nav must have items[]" });
    }
    const navAbs = path.join(store.contentDir, "_nav.json");
    const navNext = JSON.stringify(next, null, 2) + "\n";
    const headerAbs = path.join(rootDir, "components", "header.html");
    const headerNext = rewriteHeader(rootDir, next);
    const files = [
      { abs: navAbs, nextContent: navNext },
      { abs: headerAbs, nextContent: headerNext },
    ];
    const { token, changes } = buildDiff(rootDir, files);
    res.json({ token, changes });
  });

  return r;
}

module.exports = { mount };
