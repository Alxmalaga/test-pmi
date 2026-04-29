import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it, expect } from "vitest";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const { parse } = require("../../cms/lib/sanitizer/parse");
const { classMap } = require("../../cms/lib/sanitizer/classMap");
const { cssDistill } = require("../../cms/lib/sanitizer/cssDistill");
const { assetExtract } = require("../../cms/lib/sanitizer/assetExtract");
const { jsStrip } = require("../../cms/lib/sanitizer/jsStrip");
const { blockInfer } = require("../../cms/lib/sanitizer/blockInfer");
const { sanitize } = require("../../cms/lib/sanitizer");

function loadFixture(name) {
  return fs.readFileSync(path.join(__dirname, "golden", name), "utf8");
}

describe("parse", () => {
  it("strips inline scripts and onclick handlers from the AST", () => {
    const html = `<section><button onclick="alert(1)">x</button><script>console.log("hi")</script></section>`;
    const out = parse({ html });
    expect(out.root.querySelector("script")).toBeNull();
    expect(out.root.querySelector("button").hasAttribute("onclick")).toBe(false);
    expect(out.inlineJs.length).toBe(2);
  });

  it("parses simple CSS rules into selector + declarations", () => {
    const css = `.foo { color: red; padding: 4px; } .bar { font-size: 12px; }`;
    const out = parse({ html: "<div></div>", css });
    expect(out.cssRules.length).toBe(2);
    expect(out.cssRules[0].selector).toBe(".foo");
    expect(out.cssRules[0].declarations).toEqual([
      { prop: "color", value: "red" },
      { prop: "padding", value: "4px" },
    ]);
  });
});

describe("classMap", () => {
  it("renames known framework classes to pmi- equivalents", () => {
    const html = `<section class="elementor-section"><div class="wp-block-column">x</div></section>`;
    const parsed = parse({ html });
    const out = classMap(parsed);
    expect(out.classMap["elementor-section"]).toBe("pmi-section");
    expect(out.classMap["wp-block-column"]).toBe("pmi-col");
    expect(parsed.root.getAttribute("class")).toBe("pmi-section");
  });

  it("preserves classes already prefixed pmi-", () => {
    const html = `<div class="pmi-card pmi-feature">x</div>`;
    const parsed = parse({ html });
    classMap(parsed);
    expect(parsed.root.getAttribute("class")).toBe("pmi-card pmi-feature");
  });

  it("preserves font-awesome and grid utilities", () => {
    const html = `<i class="fa fa-bolt"></i>`;
    const parsed = parse({ html });
    classMap(parsed);
    expect(parsed.root.getAttribute("class")).toBe("fa fa-bolt");
  });
});

describe("cssDistill", () => {
  it("drops rules whose selectors do not match the AST (selectors get rewritten via classMap)", () => {
    const html = `<section class="kept">x</section>`;
    const css = `.kept { color: red; } .unused { color: blue; }`;
    const parsed = parse({ html, css });
    const cm = classMap(parsed);
    const out = cssDistill({ root: parsed.root, cssRules: parsed.cssRules, classMap: cm.classMap });
    // .kept got rewritten via classMap to .pmi-kept and matches the rewritten root.
    expect(out.kept.some((r) => r.selector === ".pmi-kept")).toBe(true);
    expect(out.dropped).toContain(".unused");
  });

  it("maps known foreign colors to PMI CSS variables", () => {
    const html = `<section class="foo">x</section>`;
    const css = `.foo { background: #3a8dff; }`;
    const parsed = parse({ html, css });
    const cm = classMap(parsed);
    const out = cssDistill({ root: parsed.root, cssRules: parsed.cssRules, classMap: cm.classMap });
    const rule = out.kept.find((r) => r.selector === ".pmi-foo");
    expect(rule).toBeTruthy();
    expect(rule.declarations[0].value).toContain("var(--pmi-blue)");
    expect(out.mappings.some((m) => m.kind === "color")).toBe(true);
  });
});

describe("assetExtract", () => {
  it("collects img src/srcset, source srcset, video poster, inline url(), and css url()", () => {
    const html = `
      <section style="background-image: url('https://example.com/bg.jpg');">
        <img src="https://example.com/a.jpg" srcset="https://example.com/a-2x.jpg 2x">
        <video poster="https://example.com/poster.png"><source srcset="https://example.com/v.mp4"></video>
      </section>`;
    const css = `@font-face { src: url('https://example.com/font.woff2') format('woff2'); }`;
    const parsed = parse({ html, css });
    const out = assetExtract({ root: parsed.root, cssRules: parsed.cssRules });
    const urls = out.manifest.map((m) => m.url).sort();
    expect(urls).toContain("https://example.com/a.jpg");
    expect(urls).toContain("https://example.com/a-2x.jpg");
    expect(urls).toContain("https://example.com/bg.jpg");
    expect(urls).toContain("https://example.com/poster.png");
    expect(urls).toContain("https://example.com/font.woff2");
  });

  it("ignores data: urls", () => {
    const html = `<img src="data:image/png;base64,AAAA">`;
    const parsed = parse({ html });
    const out = assetExtract({ root: parsed.root, cssRules: [] });
    expect(out.manifest).toEqual([]);
  });
});

describe("jsStrip", () => {
  it("classifies jQuery hover via recipe library", () => {
    const out = jsStrip({ inlineJs: [{ code: `$('.x').hover(function(){})` }] });
    expect(out.dropped[0].recipe).toBe("jquery-hover");
  });

  it("flags unknown scripts for manual review", () => {
    const out = jsStrip({ inlineJs: [{ code: `customSdk.boot();` }] });
    expect(out.dropped[0].recipe).toBeNull();
    expect(out.dropped[0].replacement).toBe("manual review");
  });
});

describe("blockInfer", () => {
  it("infers hero from elementor section with h1", () => {
    const parsed = parse({ html: loadFixture("hero-foreign.html") });
    classMap(parsed);
    const out = blockInfer({ root: parsed.root });
    expect(out.matched).toBe(true);
    expect(out.kind).toBe("hero");
    expect(out.block.heading).toBe("Welcome to Foreign Site");
    expect(out.block.bgImage).toBe("https://example.com/hero-foreign.jpg");
    expect(out.block.ctaLabel).toBe("Get in touch");
  });

  it("infers cards from a grid of similar columns", () => {
    const parsed = parse({ html: loadFixture("cards-foreign.html") });
    classMap(parsed);
    const out = blockInfer({ root: parsed.root });
    expect(out.matched).toBe(true);
    expect(out.kind).toBe("cards");
    expect(out.block.items.length).toBe(3);
    expect(out.block.items[0].icon).toMatch(/^fa-/);
  });

  it("infers cta from callout with two buttons", () => {
    const parsed = parse({ html: loadFixture("cta-foreign.html") });
    classMap(parsed);
    const out = blockInfer({ root: parsed.root });
    expect(out.matched).toBe(true);
    expect(out.kind).toBe("cta");
    expect(out.block.primaryLabel).toBe("Contact us");
    expect(out.block.secondaryLabel).toBe("View prospectus");
  });

  it("falls back to gdlr-wrapper for unrecognized markup", () => {
    const parsed = parse({ html: `<aside><p>floating note</p></aside>` });
    classMap(parsed);
    const out = blockInfer({ root: parsed.root });
    expect(out.matched).toBe(false);
    expect(out.kind).toBe("gdlr-wrapper");
    expect(out.block.rawHTML).toContain("floating note");
  });
});

describe("sanitize (full pipeline)", () => {
  it("returns a usable cards block + report from a foreign WP section", async () => {
    const out = await sanitize({ html: loadFixture("cards-foreign.html") });
    expect(out.matched).toBe(true);
    expect(out.block.type).toBe("cards");
    expect(out.cleanedHtml).toContain("pmi-section");
    expect(out.cleanedHtml).toContain("pmi-col");
    expect(out.report.entries.some((e) => e.category === "class-rename")).toBe(true);
  });

  it("never throws on malformed input — falls back to wrapper", async () => {
    const out = await sanitize({ html: `<<<not really html>>>` });
    expect(out.matched).toBe(false);
    expect(out.block.type).toBe("gdlr-wrapper");
  });

  it("captures dropped scripts and recipe matches in the report", async () => {
    const out = await sanitize({ html: loadFixture("hero-foreign.html") });
    const jsEntries = out.report.entries.filter((e) => e.category === "js-strip");
    expect(jsEntries.length).toBeGreaterThan(0);
    expect(jsEntries.some((e) => e.message.includes("jquery-hover"))).toBe(true);
  });

  it("rewrites asset URLs when an assetResolver is provided", async () => {
    const fakeResolver = {
      async resolve(url) {
        if (url.startsWith("data:")) return url;
        return "/assets/images/imported/" + url.split("/").pop();
      },
    };
    const out = await sanitize({ html: loadFixture("hero-foreign.html"), assetResolver: fakeResolver });
    expect(out.cleanedHtml).toContain("/assets/images/imported/hero-foreign.jpg");
    expect(out.assets.rewrites.length).toBeGreaterThan(0);
  });
});
