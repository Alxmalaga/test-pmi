import { describe, it, expect } from "vitest";
import { extractRecords } from "../admin/search-extract.js";

describe("extractRecords", () => {
  it("emits one record per non-empty string leaf", () => {
    const records = extractRecords({
      source: { title: "Hello", description: "World", empty: "", blank: "   " },
      kind: "page",
      parentId: "home",
    });
    expect(records).toHaveLength(2);
    expect(records.map((r) => r.text).sort()).toEqual(["Hello", "World"]);
  });

  it("uses bracket notation for arrays", () => {
    const records = extractRecords({
      source: { blocks: [{ type: "hero", title: "A" }, { type: "cta", title: "B" }] },
      kind: "page",
      parentId: "home",
    });
    const titles = records.filter((r) => r.text === "A" || r.text === "B");
    expect(titles).toHaveLength(2);
    expect(titles.map((r) => r.fieldPath).sort()).toEqual([
      "blocks[0].title",
      "blocks[1].title",
    ]);
  });

  it("descends into deeply nested items", () => {
    const records = extractRecords({
      source: {
        blocks: [
          {
            type: "cards",
            items: [
              { title: "First card", body: "Body one" },
              { title: "Second card", body: "Body two" },
            ],
          },
        ],
      },
      kind: "page",
      parentId: "services",
    });
    const second = records.find((r) => r.text === "Second card");
    expect(second).toBeDefined();
    expect(second.fieldPath).toBe("blocks[0].items[1].title");
    expect(second.parentId).toBe("services");
    expect(second.kind).toBe("page");
  });

  it("skips metadata keys (slug, theme, _id, type, thumbHash)", () => {
    const records = extractRecords({
      source: {
        slug: "home",
        theme: "dark",
        _id: "abc",
        type: "page",
        thumbHash: "ffffeeee",
        title: "Real content",
      },
      kind: "page",
      parentId: "home",
    });
    expect(records).toHaveLength(1);
    expect(records[0].text).toBe("Real content");
  });

  it("flags URL-like fields with isUrl=true", () => {
    const records = extractRecords({
      source: {
        href: "/services/",
        image: "/assets/x.jpg",
        title: "Title here",
      },
      kind: "page",
      parentId: "home",
    });
    const url = records.filter((r) => r.isUrl);
    const text = records.filter((r) => !r.isUrl);
    expect(url.map((r) => r.fieldPath).sort()).toEqual(["href", "image"]);
    expect(text.map((r) => r.fieldPath)).toEqual(["title"]);
  });

  it("URL detection survives array indices in path", () => {
    const records = extractRecords({
      source: { actions: [{ label: "Click", href: "/go" }] },
      kind: "page",
      parentId: "home",
    });
    const href = records.find((r) => r.text === "/go");
    expect(href.isUrl).toBe(true);
    expect(href.fieldPath).toBe("actions[0].href");
  });

  it("propagates kind, parentId, tags onto every record", () => {
    const records = extractRecords({
      source: { name: "My template", blocks: [{ type: "cta", title: "Go" }] },
      kind: "template",
      parentId: "my-template",
      tags: ["marketing", "homepage"],
    });
    for (const r of records) {
      expect(r.kind).toBe("template");
      expect(r.parentId).toBe("my-template");
      expect(r.tags).toEqual(["marketing", "homepage"]);
    }
  });

  it("handles null and undefined values without throwing", () => {
    const records = extractRecords({
      source: { title: "Yes", a: null, b: undefined, nested: { c: null, d: "Value" } },
      kind: "page",
      parentId: "home",
    });
    expect(records.map((r) => r.text).sort()).toEqual(["Value", "Yes"]);
  });

  it("emits unique ids per record", () => {
    const records = extractRecords({
      source: {
        blocks: [
          { type: "hero", title: "Same text" },
          { type: "cta",  title: "Same text" },
        ],
      },
      kind: "page",
      parentId: "home",
    });
    const ids = records.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("indexes nav i18n nested structures", () => {
    const records = extractRecords({
      source: {
        items: [
          { label: "Services", href: "/services/", children: [
            { label: "Strategy", href: "/services/strategy/" },
          ]},
        ],
      },
      kind: "nav",
      parentId: "_nav",
    });
    expect(records.map((r) => r.text).sort()).toEqual([
      "/services/",
      "/services/strategy/",
      "Services",
      "Strategy",
    ]);
    const strategyLabel = records.find((r) => r.text === "Strategy");
    expect(strategyLabel.fieldPath).toBe("items[0].children[0].label");
  });
});
