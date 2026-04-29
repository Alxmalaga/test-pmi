const express = require("express");
const { status, commit } = require("../lib/gitOps");

function mount(ctx) {
  const r = express.Router();
  const { rootDir } = ctx;

  r.get("/status", (req, res) => {
    res.json(status(rootDir));
  });

  r.post("/", (req, res) => {
    const { files, message, dry } = req.body || {};
    if (!Array.isArray(files) || files.length === 0) {
      return res.status(400).json({ error: "files[] required" });
    }
    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "message required" });
    }
    try {
      const result = commit(rootDir, files, message, { dry: !!dry });
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return r;
}

module.exports = { mount };
