// renderSandbox.js — serves a sandboxed HTML doc for any source (page or template),
// with admin/sandbox-bridge.js injected so the parent admin window can hover-outline
// and click-pick a section.
//
// GET /api/render-sandbox/page/:slug
// GET /api/render-sandbox/template/:id

const express = require("express");
const fs = require("fs");
const path = require("path");
const { renderSandboxDocument } = require("../lib/templateRender");
const { makeTemplateStore } = require("../lib/templateStore");

let cachedBridge = null;
function loadBridge(rootDir) {
  if (cachedBridge != null) return cachedBridge;
  const file = path.join(rootDir, "admin", "sandbox-bridge.js");
  try {
    cachedBridge = fs.readFileSync(file, "utf8");
  } catch {
    cachedBridge = "";
  }
  return cachedBridge;
}

function mount(ctx) {
  const r = express.Router();
  const { rootDir, store: pageStore } = ctx;
  const templateStore = makeTemplateStore({ rootDir });

  r.get("/page/:slug", (req, res) => {
    const entry = pageStore.read(req.params.slug);
    if (!entry) return res.status(404).send("page not found");
    const html = renderSandboxDocument({
      template: { name: entry.data.title || req.params.slug, blocks: entry.data.blocks || [] },
      injectScript: loadBridge(rootDir),
    });
    res.set("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });

  r.get("/template/:id", (req, res) => {
    const data = templateStore.read(req.params.id);
    if (!data) return res.status(404).send("template not found");
    const html = renderSandboxDocument({ template: data, injectScript: loadBridge(rootDir) });
    res.set("Content-Type", "text/html; charset=utf-8");
    res.send(html);
  });

  return r;
}

module.exports = { mount };
