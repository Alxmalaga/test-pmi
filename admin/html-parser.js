// html-parser.js — Parse an uploaded HTML file and extract blocks.
// Supports standard HTML sections AND gdlr-core (GoodLayers) page builder format.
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

  // Try gdlr-core format first (GoodLayers page builder)
  let blocks = discoverGdlrCoreSections(doc);

  // Fall back to standard HTML section discovery
  if (!blocks.length) {
    const sections = discoverSections(doc);
    blocks = sections.map(sectionToBlock).filter(Boolean);
  }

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
// gdlr-core (GoodLayers Page Builder) support
// ---------------------------------------------------------------------------

/**
 * Detect gdlr-core wrappers in the document and extract them as blocks.
 * gdlr-core uses: .gdlr-core-pbf-wrapper (section container)
 *                 .gdlr-core-pbf-column (column)
 *                 .gdlr-core-title-item, .gdlr-core-text-box-item, etc.
 */
function discoverGdlrCoreSections(doc) {
  const wrappers = [...doc.querySelectorAll(".gdlr-core-pbf-wrapper")];
  if (!wrappers.length) return [];

  return wrappers.map(wrapper => extractGdlrWrapper(wrapper)).filter(Boolean);
}

/**
 * Convert a gdlr-core wrapper element into a block.
 * Analyzes the internal structure and maps to the closest block type.
 */
function extractGdlrWrapper(wrapper) {
  const wrapperId = wrapper.id || "";
  const wrapperClass = wrapper.className || "";

  // Collect all item elements inside this wrapper
  const items = [...wrapper.querySelectorAll("[class*='gdlr-core-item']")];
  const titleItems = [...wrapper.querySelectorAll(".gdlr-core-title-item")];
  const textItems = [...wrapper.querySelectorAll(".gdlr-core-text-box-item")];
  const dividerItems = [...wrapper.querySelectorAll(".gdlr-core-divider-item")];
  const imageItems = [...wrapper.querySelectorAll(".gdlr-core-image-item")];
  const buttonItems = [...wrapper.querySelectorAll(".gdlr-core-button-item")];
  const columnEls = [...wrapper.querySelectorAll(".gdlr-core-pbf-column")];

  // Determine the wrapper's semantic role
  const cls = wrapperClass.toLowerCase();

  // --- Hero-like: wrapper with large background image or prominent heading ---
  const bgStyle = wrapper.getAttribute("style") || "";
  const hasBgImage = /background/.test(bgStyle) && /url\(/.test(bgStyle);
  const mainHeading = wrapper.querySelector("h1") || wrapper.querySelector(".gdlr-core-title-item .gdlr-core-title-item-title");
  if (hasBgImage && mainHeading && items.length <= 3) {
    return extractGdlrHero(wrapper, mainHeading, bgStyle);
  }

  // --- Cards-like: multiple columns with similar structure ---
  if (columnEls.length >= 2) {
    const cardBlocks = columnEls.map(col => extractGdlrColumn(col)).filter(Boolean);
    if (cardBlocks.length >= 2) {
      const heading = titleItems[0]?.querySelector(".gdlr-core-title-item-title")?.textContent?.trim() || "";
      return {
        type: "cards",
        _id: uid(),
        heading,
        columns: Math.min(4, Math.max(2, cardBlocks.length)),
        items: cardBlocks.map(cb => ({
          icon: cb.icon || "fa-star",
          title: cb.title || "",
          text: cb.text || "",
        })),
      };
    }
  }

  // --- Text + Image: one column with text and image ---
  if (columnEls.length === 1 || (textItems.length && imageItems.length)) {
    return extractGdlrTextImage(wrapper, titleItems, textItems, imageItems, buttonItems);
  }

  // --- CTA-like: wrapper with button items and heading ---
  if (buttonItems.length && (mainHeading || titleItems.length)) {
    return extractGdlrCTA(wrapper, titleItems, buttonItems);
  }

  // --- Table: wrapper contains a table ---
  const tableEl = wrapper.querySelector("table");
  if (tableEl) {
    return extractTable(wrapper);
  }

  // --- Testimonial: wrapper contains blockquote or quote-like items ---
  const quoteEls = wrapper.querySelectorAll("blockquote, [class*=quote]");
  if (quoteEls.length) {
    return extractTestimonial(wrapper);
  }

  // --- Fallback: generic text block ---
  if (textItems.length || titleItems.length) {
    return extractGdlrGeneric(wrapper, titleItems, textItems, buttonItems);
  }

  // --- Last resort: raw HTML wrapper block ---
  return extractGdlrRawWrapper(wrapper);
}

function extractGdlrHero(wrapper, headingEl, bgStyle) {
  const bgMatch = bgStyle.match(/background(?:-image)?:\s*url\(['"]?([^'")\s]+)/i);
  const subEl = wrapper.querySelector(".gdlr-core-text-box-item p, .gdlr-core-text-box-item .gdlr-core-text-box-item-content");
  const btnEl = wrapper.querySelector(".gdlr-core-button-item a, .gdlr-core-button");
  return {
    type: "hero",
    _id: uid(),
    heading: headingEl?.textContent?.trim() || "",
    subheading: subEl?.textContent?.trim() || "",
    ctaLabel: btnEl?.textContent?.trim() || "",
    ctaHref: btnEl?.getAttribute("href") || "",
    bgImage: bgMatch?.[1] || "",
    overlay: 0.45,
  };
}

function extractGdlrColumn(col) {
  const titleEl = col.querySelector(".gdlr-core-title-item-title");
  const textEl = col.querySelector(".gdlr-core-text-box-item-content, .gdlr-core-text-box-item p");
  const iconEl = col.querySelector("[class*=fa-], .gdlr-core-icon");
  const imgEl = col.querySelector("img");
  return {
    icon: iconEl?.className?.match(/fa-[\w-]+/)?.[0] || "fa-star",
    title: titleEl?.textContent?.trim() || "",
    text: textEl?.textContent?.trim() || imgEl?.getAttribute("alt") || "",
  };
}

function extractGdlrTextImage(wrapper, titleItems, textItems, imageItems, buttonItems) {
  const heading = titleItems[0]?.querySelector(".gdlr-core-title-item-title")?.textContent?.trim() || "";
  const bodyEls = textItems.length
    ? textItems[0].querySelectorAll("p, .gdlr-core-text-box-item-content")
    : wrapper.querySelectorAll("p");
  const body = [...bodyEls].map(p => p.textContent.trim()).filter(Boolean).join("\n\n");
  const img = imageItems[0]?.querySelector("img") || wrapper.querySelector("img");
  const btn = buttonItems[0]?.querySelector("a") || wrapper.querySelector("a[href]");

  return {
    type: "textImage",
    _id: uid(),
    heading,
    body,
    image: img?.getAttribute("src") || "",
    imageAlt: img?.getAttribute("alt") || "",
    imagePosition: "right",
    ctaLabel: btn?.textContent?.trim() || "",
    ctaHref: btn?.getAttribute("href") || "",
  };
}

function extractGdlrCTA(wrapper, titleItems, buttonItems) {
  const heading = titleItems[0]?.querySelector(".gdlr-core-title-item-title")?.textContent?.trim() || "";
  const subEl = wrapper.querySelector(".gdlr-core-text-box-item p, .gdlr-core-text-box-item-content");
  const btns = buttonItems.map(bi => bi.querySelector("a")).filter(Boolean);
  return {
    type: "cta",
    _id: uid(),
    heading,
    subheading: subEl?.textContent?.trim() || "",
    primaryLabel: btns[0]?.textContent?.trim() || "",
    primaryHref: btns[0]?.getAttribute("href") || "",
    secondaryLabel: btns[1]?.textContent?.trim() || "",
    secondaryHref: btns[1]?.getAttribute("href") || "",
    bgColor: "#0e2340",
  };
}

function extractGdlrGeneric(wrapper, titleItems, textItems, buttonItems) {
  const heading = titleItems[0]?.querySelector(".gdlr-core-title-item-title")?.textContent?.trim() || "";
  const bodyEls = textItems.length
    ? textItems[0].querySelectorAll("p, .gdlr-core-text-box-item-content")
    : wrapper.querySelectorAll("p");
  const body = [...bodyEls].map(p => p.textContent.trim()).filter(Boolean).join("\n\n");
  const btn = buttonItems[0]?.querySelector("a") || wrapper.querySelector("a[href]");
  const img = wrapper.querySelector("img");

  if (img) {
    return {
      type: "textImage",
      _id: uid(),
      heading,
      body,
      image: img?.getAttribute("src") || "",
      imageAlt: img?.getAttribute("alt") || "",
      imagePosition: "right",
      ctaLabel: btn?.textContent?.trim() || "",
      ctaHref: btn?.getAttribute("href") || "",
    };
  }

  return {
    type: "textImage",
    _id: uid(),
    heading,
    body,
    image: "",
    imageAlt: "",
    imagePosition: "right",
    ctaLabel: btn?.textContent?.trim() || "",
    ctaHref: btn?.getAttribute("href") || "",
  };
}

function extractGdlrRawWrapper(wrapper) {
  // Serialize the wrapper's inner HTML for the raw-html block
  const innerHTML = wrapper.innerHTML?.trim() || "";
  const heading = wrapper.querySelector("h1,h2,h3,h4")?.textContent?.trim() || "";
  return {
    type: "gdlr-wrapper",
    _id: uid(),
    heading,
    rawHTML: innerHTML,
    wrapperClass: wrapper.className || "",
    wrapperId: wrapper.id || "",
  };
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
