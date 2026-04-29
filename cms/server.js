const express = require("express");
const cors = require("cors");
const path = require("path");
const { makeStore } = require("./lib/contentStore");

const rootDir = path.resolve(__dirname, "..");
const store = makeStore(rootDir);
const ctx = { rootDir, store };


const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "5mb" }));

// Sirve la carpeta cms-preview directamente en la raíz
app.use('/cms-preview', express.static(path.join(rootDir, 'cms-preview')));
// Sirve archivos de backup como estáticos bajo /api/backups
app.use('/api/backups', express.static(path.join(rootDir, 'backups')));
// Sirve archivos estáticos desde la raíz del proyecto (incluye /assets, /images, etc)
app.use(express.static(rootDir));

app.use("/api/pages", require("./routes/pages").mount(ctx));
app.use("/api/diff", require("./routes/diff").mount(ctx));

// Generic confirm: commit any pending token's files (works for content JSON,
// nav/header, new-page bundles, etc). Mirrors pages.PUT logic.
app.post("/api/confirm", (req, res) => {
  const { consumeToken } = require("./lib/diffEngine");
  const { snapshot } = require("./lib/backup");
  const fs = require("fs");
  const path = require("path");
  const { token } = req.body || {};
  if (!token) return res.status(400).json({ error: "token required" });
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

app.use("/api/images", require("./routes/images").mount(ctx));
app.use("/api/nav", require("./routes/nav").mount(ctx));
app.use("/api/preview", require("./routes/preview").mount(ctx));
app.use("/api/publish", require("./routes/publish").mount(ctx));
app.use("/api/templates", require("./routes/templates").mount(ctx));
app.use("/api/render-sandbox", require("./routes/renderSandbox").mount(ctx));
app.use("/api/sanitize", require("./routes/sanitize").mount(ctx));
app.use("/api/merge", require("./routes/merge").mount(ctx));

app.get("/api/status", (req, res) => {
  const { status } = require("./lib/gitOps");
  res.json(status(rootDir));
});

app.get("/api/health", (req, res) => res.json({ ok: true }));

const PORT = 4000;
app.listen(PORT, "127.0.0.1", () => {
  console.log(`[cms] listening on http://127.0.0.1:${PORT}`);
  console.log(`[cms] content dir: ${store.contentDir}`);
});
