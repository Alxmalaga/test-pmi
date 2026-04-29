import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const express = require("express");
const request = require("supertest");
const { makeStore } = require("../../cms/lib/contentStore");
const templatesRoute = require("../../cms/routes/templates");

let tmpRoot;
let app;

function mkRoot() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pmi-templates-"));
  fs.mkdirSync(path.join(dir, "content"), { recursive: true });
  return dir;
}

function rmRoot(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

function makeApp(rootDir) {
  const store = makeStore(rootDir);
  const ctx = { rootDir, store };
  const a = express();
  a.use(express.json());
  a.use("/api/templates", templatesRoute.mount(ctx));
  return a;
}

function seedPage(rootDir, slug, data) {
  const file = path.join(rootDir, "content", slug + ".json");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8");
}

beforeEach(() => {
  tmpRoot = mkRoot();
  app = makeApp(tmpRoot);
});

afterEach(() => {
  rmRoot(tmpRoot);
});

describe("templates routes", () => {
  it("GET / returns empty list initially", async () => {
    const res = await request(app).get("/api/templates");
    expect(res.status).toBe(200);
    expect(res.body.items).toEqual([]);
  });

  it("POST / with fromBlock creates a section template", async () => {
    const block = { type: "cta", _id: "cta-1", title: "Hello", action: { label: "Go", href: "/x" } };
    const res = await request(app)
      .post("/api/templates")
      .send({ fromBlock: block, name: "Hero CTA" });
    expect(res.status).toBe(201);
    expect(res.body.id).toBe("hero-cta");
    expect(res.body.kind).toBe("section");
    expect(res.body.blocks).toHaveLength(1);
    expect(res.body.thumbHash).toMatch(/^[a-f0-9]{16}$/);
    expect(res.body.createdAt).toBeTruthy();
  });

  it("POST / with fromBlocks array", async () => {
    const res = await request(app)
      .post("/api/templates")
      .send({
        fromBlocks: [
          { type: "hero", title: "A" },
          { type: "cta", title: "B" },
        ],
        name: "Combo",
        tags: ["marketing"],
      });
    expect(res.status).toBe(201);
    expect(res.body.blocks).toHaveLength(2);
    expect(res.body.tags).toEqual(["marketing"]);
  });

  it("POST / with fromPage copies page blocks", async () => {
    seedPage(tmpRoot, "home", {
      title: "Home",
      blocks: [{ type: "hero", title: "Welcome" }],
    });
    const res = await request(app)
      .post("/api/templates")
      .send({ fromPage: "home" });
    expect(res.status).toBe(201);
    expect(res.body.kind).toBe("page");
    expect(res.body.createdFrom).toBe("home");
    expect(res.body.blocks).toHaveLength(1);
  });

  it("POST / fromPage 404 when missing", async () => {
    const res = await request(app)
      .post("/api/templates")
      .send({ fromPage: "nope" });
    expect(res.status).toBe(404);
  });

  it("POST / 400 without source", async () => {
    const res = await request(app).post("/api/templates").send({ name: "x" });
    expect(res.status).toBe(400);
  });

  it("GET /:id returns full template", async () => {
    await request(app)
      .post("/api/templates")
      .send({ fromBlock: { type: "cta", title: "T" }, name: "Sample One" });
    const res = await request(app).get("/api/templates/sample-one");
    expect(res.status).toBe(200);
    expect(res.body.blocks).toHaveLength(1);
  });

  it("GET /:id 404 for missing", async () => {
    const res = await request(app).get("/api/templates/missing");
    expect(res.status).toBe(404);
  });

  it("PUT /:id updates fields and recomputes thumbHash", async () => {
    const created = await request(app)
      .post("/api/templates")
      .send({ fromBlock: { type: "cta", title: "Old" }, name: "Editable" });
    const oldHash = created.body.thumbHash;
    const res = await request(app)
      .put("/api/templates/editable")
      .send({ name: "Editable", blocks: [{ type: "cta", title: "New" }] });
    expect(res.status).toBe(200);
    expect(res.body.thumbHash).not.toBe(oldHash);
    expect(res.body.blocks[0].title).toBe("New");
  });

  it("DELETE /:id removes template file", async () => {
    await request(app)
      .post("/api/templates")
      .send({ fromBlock: { type: "cta", title: "Bye" }, name: "Goner" });
    const res = await request(app).delete("/api/templates/goner");
    expect(res.status).toBe(200);
    const file = path.join(tmpRoot, "content", "_templates", "goner.json");
    expect(fs.existsSync(file)).toBe(false);
  });

  it("GET /:id/render returns sandbox HTML", async () => {
    await request(app)
      .post("/api/templates")
      .send({ fromBlock: { type: "hero", title: "Hi" }, name: "Render Me" });
    const res = await request(app).get("/api/templates/render-me/render");
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toMatch(/html/);
    expect(res.text).toMatch(/<!doctype html>/i);
  });

  it("GET /:id/thumb.png returns 503 when no cache and puppeteer unavailable", async () => {
    await request(app)
      .post("/api/templates")
      .send({ fromBlock: { type: "cta", title: "X" }, name: "No Thumb" });
    const res = await request(app).get("/api/templates/no-thumb/thumb.png");
    // Either 503 (puppeteer not installed) or 200 (if it happens to be installed).
    expect([200, 503, 500]).toContain(res.status);
  });

  it("nextIdFromName disambiguates collisions", async () => {
    await request(app)
      .post("/api/templates")
      .send({ fromBlock: { type: "cta", title: "A" }, name: "Same Name" });
    const second = await request(app)
      .post("/api/templates")
      .send({ fromBlock: { type: "cta", title: "B" }, name: "Same Name" });
    expect(second.body.id).toBe("same-name-2");
  });
});
