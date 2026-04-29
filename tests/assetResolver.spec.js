import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { makeAssetResolver, sha1 } = require("../cms/lib/assetResolver");

let tmpRoot;

function mkRoot() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pmi-assetresolver-"));
  fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
  fs.mkdirSync(path.join(dir, "content"), { recursive: true });
  return dir;
}

function rmRoot(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
}

function fakeFetch(map) {
  return async (url) => {
    if (!map.has(url)) {
      return { ok: false, status: 404, statusText: "Not Found", arrayBuffer: async () => new ArrayBuffer(0) };
    }
    const buf = map.get(url);
    return { ok: true, status: 200, statusText: "OK", arrayBuffer: async () => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) };
  };
}

beforeEach(() => { tmpRoot = mkRoot(); });
afterEach(() => { rmRoot(tmpRoot); });

describe("assetResolver", () => {
  it("returns absolute /assets/ URLs unchanged", async () => {
    const r = makeAssetResolver({ rootDir: tmpRoot });
    expect(await r.resolve("/assets/images/foo.jpg")).toBe("/assets/images/foo.jpg");
  });

  it("returns data: URLs unchanged", async () => {
    const r = makeAssetResolver({ rootDir: tmpRoot });
    expect(await r.resolve("data:image/png;base64,AAAA")).toBe("data:image/png;base64,AAAA");
  });

  it("downloads remote URLs into /assets/images/imported/ and records the import", async () => {
    const buf = Buffer.from("FAKEPNG");
    const fetchImpl = fakeFetch(new Map([["https://example.com/hero.png", buf]]));
    const r = makeAssetResolver({ rootDir: tmpRoot, fetchImpl });
    const out = await r.resolve("https://example.com/hero.png", { kind: "image" });
    expect(out).toBe("/assets/images/imported/hero.png");
    expect(fs.existsSync(path.join(tmpRoot, "assets/images/imported/hero.png"))).toBe(true);
    const imports = JSON.parse(fs.readFileSync(path.join(tmpRoot, "content/_imports.json"), "utf8"));
    expect(imports.entries[0].contentHash).toBe(sha1(buf));
  });

  it("dedupes identical content via sha1 — second call returns the existing path", async () => {
    const buf = Buffer.from("SAME");
    const fetchImpl = fakeFetch(new Map([
      ["https://a.example.com/x.jpg", buf],
      ["https://b.example.com/y.jpg", buf],
    ]));
    const r = makeAssetResolver({ rootDir: tmpRoot, fetchImpl });
    const a = await r.resolve("https://a.example.com/x.jpg", { kind: "image" });
    const b = await r.resolve("https://b.example.com/y.jpg", { kind: "image" });
    expect(a).toBe(b);
    const imports = JSON.parse(fs.readFileSync(path.join(tmpRoot, "content/_imports.json"), "utf8"));
    expect(imports.entries.length).toBe(1);
  });

  it("suffixes filename when same name has different content", async () => {
    const fetchImpl = fakeFetch(new Map([
      ["https://a.example.com/img.jpg", Buffer.from("AAA")],
      ["https://b.example.com/img.jpg", Buffer.from("BBB")],
    ]));
    const r = makeAssetResolver({ rootDir: tmpRoot, fetchImpl });
    const a = await r.resolve("https://a.example.com/img.jpg", { kind: "image" });
    const b = await r.resolve("https://b.example.com/img.jpg", { kind: "image" });
    expect(a).toBe("/assets/images/imported/img.jpg");
    expect(b).toBe("/assets/images/imported/img-2.jpg");
  });

  it("places fonts in /assets/fonts/imported/", async () => {
    const fetchImpl = fakeFetch(new Map([
      ["https://example.com/font.woff2", Buffer.from("WOFF")],
    ]));
    const r = makeAssetResolver({ rootDir: tmpRoot, fetchImpl });
    const out = await r.resolve("https://example.com/font.woff2", { kind: "font" });
    expect(out).toBe("/assets/fonts/imported/font.woff2");
  });
});
