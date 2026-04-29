// html-parser.js — Parse an uploaded HTML file and extract blocks.
// Returns an array of block objects compatible with block-library.js schemas.

import { inferBlockType, BLOCK_TYPES } from "./block-library.js";

/**
 * Main entry point.
 * @param {File} file  — HTML file from a <input type="file"> or drop event
 * @returns {Promise<{ blocks: Array, meta: Object, raw: string }>}
 */
export async function parseHTMLFile(file) {
  const raw = await file.text();
  const doc = new DOMParser().parseFromString(raw, "text/html");

  const meta = extractMeta(doc);
  const sections = discoverSections(doc);
  const blocks = sections.map(sectionToBlock).filter(Boolean);

  return { blocks, meta, raw };
}

// ---------------------------------------------------------------------------
// Meta extraction
// ---------------------------------------------------------------------------

function extractMeta(doc) {
  return {
    title:       doc.querySelector("title")?.textContent?.trim() || "",
    description: doc.querySelector('meta[name="description"]')?.content || "",
    ogImage:     doc.querySelector('meta[property="og:image"]')?.content || "",
    lang:        doc.documentElement.lang || "",
  };
}

// ---------------------------------------------------------------------------
// Section discovery — tries several heuristics in order
// ---------------------------------------------------------------------------

function discoverSections(doc) {
  // Strategy 1: explicit <section> or <article> elements
  const sections = [...doc.querySelectorAll("main section, main article, body > section, body > article")];
  if (sections.length >= 2) return sections;

  // Strategy 2: top-level divs with meaningful class names
  const divs = [...doc.querySelectorAll("main > div[class], body > div[class]")]
    .filter(d => d.querySelector("h1,h2,h3,img,table"));
  if (divs.length >= 2) return divs;

  // Strategy 3: every h2 and its following siblings until next h2
  return groupByHeading(doc);
}

function groupByHeading(doc) {
  const body = doc.body;
  const groups = [];
  let current = null;
  for (const child of body.children) {
    if (/^H[12]$/i.test(child.tagName)) {
      current = document.createElement("div");
      current.appendChild(child.cloneNode(true));
      groups.push(current);
    } else if (current) {
      current.appendChild(child.cloneNode(true));
    }
  }
  return groups;
}

// ---------------------------------------------------------------------------
// Section → block conversion
// ---------------------------------------------------------------------------

function sectionToBlock(el) {
  const type = inferBlockType(el);
  if (!type || !BLOCK_TYPES[type]) return genericTextBlock(el);

  switch (type) {
    case "hero":       return extractHero(el);
    case "cards":      return extractCards(el);
    case "textImage":  return extractTextImage(el);
    case "table":      return extractTable(el);
    case "testimonial":return extractTestimonial(el);
    case "cta":        return extractCTA(el);
    default:           return genericTextBlock(el);
  }
}

// ---------------------------------------------------------------------------
// Per-type extractors
// ---------------------------------------------------------------------------

function extractHero(el) {
  const h = el.querySelector("h1,h2");
  const p = el.querySelector("p");
  const a = el.querySelector("a[href]");
  const img = el.querySelector("img");
  const style = el.getAttribute("style") || "";
  const bgMatch = style.match(/background(?:-image)?:\s*url\(['"]?([^'")\s]+)/i);

  return {
    type: "hero",
    _id: uid(),
    heading:    h?.textContent?.trim() || "",
    subheading: p?.textContent?.trim() || "",
    ctaLabel:   a?.textContent?.trim() || "",
    ctaHref:    a?.getAttribute("href") || "",
    bgImage:    bgMatch?.[1] || img?.getAttribute("src") || "",
    overlay:    0.45,
  };
}

function extractCards(el) {
  const heading = el.querySelector("h2,h3")?.textContent?.trim() || "";
  const cardEls = el.querySelectorAll("[class*=card],[class*=feature],[class*=item]");
  const items = [...cardEls].map(c => ({
    icon:  c.querySelector("[class*=fa-],[class*=icon]")?.className?.match(/fa-[\w-]+/)?.[0] || "fa-star",
    title: c.querySelector("h3,h4,strong")?.textContent?.trim() || "",
    text:  c.querySelector("p")?.textContent?.trim() || "",
  }));

  return {
    type: "cards",
    _id: uid(),
    heading,
    columns: Math.min(4, Math.max(2, items.length)),
    items: items.length ? items : BLOCK_TYPES.cards.defaults().items,
  };
}

function extractTextImage(el) {
  const img = el.querySelector("img");
  const h   = el.querySelector("h2,h3");
  const ps  = [...el.querySelectorAll("p")].map(p => p.textContent.trim()).filter(Boolean);
  const a   = el.querySelector("a[href]");
  // Determine image position by comparing img offset to text offset
  const imgLeft = img ? img.getBoundingClientRect().left : 0;
  const textLeft = h ? h.getBoundingClientRect().left : 999;
  return {
    type: "textImage",
    _id: uid(),
    heading:       h?.textContent?.trim() || "",
    body:          ps.join("\n\n"),
    image:         img?.getAttribute("src") || "",
    imageAlt:      img?.getAttribute("alt") || "",
    imagePosition: imgLeft < textLeft ? "left" : "right",
    ctaLabel:      a?.textContent?.trim() || "",
    ctaHref:       a?.getAttribute("href") || "",
  };
}

function extractTable(el) {
  const tableEl = el.querySelector("table") || el;
  const heading  = el.querySelector("h2,h3")?.textContent?.trim() || "";
  const ths = [...tableEl.querySelectorAll("thead th, tr:first-child th, tr:first-child td")]
    .map(c => c.textContent.trim());
  const rows = [...tableEl.querySelectorAll("tbody tr, tr:not(:first-child)")]
    .map(r => [...r.querySelectorAll("td,th")].map(c => c.textContent.trim()));
  return {
    type: "table",
    _id: uid(),
    heading,
    caption: tableEl.querySelector("caption")?.textContent?.trim() || "",
    headers: ths.length ? ths : ["Column 1", "Column 2", "Column 3"],
    rows:    rows.length ? rows : [["", "", ""]],
  };
}

function extractTestimonial(el) {
  const heading = el.querySelector("h2,h3")?.textContent?.trim() || "";
  const quoteEls = el.querySelectorAll("blockquote, [class*=quote], [class*=testimonial]");
  const items = [...quoteEls].map(q => ({
    quote:  q.querySelector("p,q")?.textContent?.trim() || q.textContent.trim(),
    author: q.querySelector("cite,[class*=author],[class*=name]")?.textContent?.trim() || "",
    role:   q.querySelector("[class*=role],[class*=title],[class*=company]")?.textContent?.trim() || "",
  }));
  return {
    type: "testimonial",
    _id: uid(),
    heading,
    items: items.length ? items : BLOCK_TYPES.testimonial.defaults().items,
  };
}

function extractCTA(el) {
  const h  = el.querySelector("h2,h3");
  const p  = el.querySelector("p");
  const as = [...el.querySelectorAll("a[href]")];
  return {
    type: "cta",
    _id: uid(),
    heading:        h?.textContent?.trim() || "",
    subheading:     p?.textContent?.trim() || "",
    primaryLabel:   as[0]?.textContent?.trim() || "",
    primaryHref:    as[0]?.getAttribute("href") || "",
    secondaryLabel: as[1]?.textContent?.trim() || "",
    secondaryHref:  as[1]?.getAttribute("href") || "",
    bgColor:        "#0e2340",
  };
}

function genericTextBlock(el) {
  // Fall back to textImage with no image
  const h = el.querySelector("h1,h2,h3");
  const ps = [...el.querySelectorAll("p")].map(p => p.textContent.trim()).filter(Boolean);
  return {
    type: "textImage",
    _id: uid(),
    heading:       h?.textContent?.trim() || "",
    body:          ps.join("\n\n"),
    image:         "",
    imageAlt:      "",
    imagePosition: "right",
    ctaLabel:      "",
    ctaHref:       "",
  };
}

function uid() {
  return crypto.randomUUID();
}
