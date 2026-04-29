const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const { optimize } = require("../lib/imagePipeline");

function mount(ctx) {
  const r = express.Router();
  const { rootDir } = ctx;
  const imagesRoot = path.join(rootDir, "images");

  const upload = multer({
    storage: multer.diskStorage({
      destination: (req, file, cb) => {
        const sub = (req.body.subdir || "web").replace(/[^a-z0-9/_-]/gi, "");
        const dest = path.join(imagesRoot, sub);
        fs.mkdirSync(dest, { recursive: true });
        cb(null, dest);
      },
      filename: (req, file, cb) => {
        const safe = file.originalname.replace(/[^a-z0-9._-]/gi, "_");
        cb(null, safe);
      },
    }),
    limits: { fileSize: 25 * 1024 * 1024 },
  });

  r.get("/", (req, res) => {
    const items = [];
    function walk(dir, rel) {
      if (!fs.existsSync(dir)) return;
      for (const name of fs.readdirSync(dir)) {
        const abs = path.join(dir, name);
        const stat = fs.statSync(abs);
        if (stat.isDirectory()) walk(abs, rel + "/" + name);
        else if (/\.(jpe?g|png|webp|svg)$/i.test(name)) {
          items.push({
            url: "/images" + rel + "/" + name,
            bytes: stat.size,
            mtime: stat.mtime.toISOString(),
          });
        }
      }
    }
    walk(imagesRoot, "");
    items.sort((a, b) => b.mtime.localeCompare(a.mtime));
    res.json({ items });
  });

  r.post("/", upload.single("file"), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: "no file" });
    try {
      await optimize(req.file.path);
    } catch (err) {
      console.warn("[cms] optimize failed:", err.message);
    }
    const rel = "/" + path.relative(rootDir, req.file.path).replace(/\\/g, "/");
    res.json({ url: rel });
  });

  return r;
}

module.exports = { mount };
