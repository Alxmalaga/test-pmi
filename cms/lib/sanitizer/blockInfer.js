// blockInfer.js — pure: take cleaned AST root + try to fill a block-library type.
// Mirrors admin/block-library.js types: hero | cards | textImage | table | testimonial | cta | gdlrWrapper.
// Falls back to gdlrWrapper (raw HTML) when no type matches confidently.

function text(el) {
  return (el && (el.textContent || "").trim()) || "";
}

function attr(el, name) {
  return (el && el.getAttribute && el.getAttribute(name)) || "";
}

function inferHero(root) {
  if (!root.querySelector) return null;
  const heading = root.querySelector("h1, h2");
  if (!heading) return null;
  const cls = (root.getAttribute("class") || "").toLowerCase();
  // "banner" alone (e.g. cta-banner) is not enough — require an explicit hero marker.
  const isHero = /(^|\s|-)(hero|jumbo|page-header|page-title)(-|\s|$)/.test(cls) || root.tagName === "HEADER";
  const heroDescendant = root.querySelector("[class*='hero'], [data-hero]");
  if (!isHero && !heroDescendant) return null;

  const sub = root.querySelector("h2, h3, p");
  const cta = root.querySelector("a.pmi-button, a.pmi-button-primary, a[class*='button'], a.btn");
  const bg = pickBg(root);
  return {
    type: "hero",
    heading: text(heading),
    subheading: sub && sub !== heading ? text(sub) : "",
    ctaLabel: text(cta),
    ctaHref: attr(cta, "href"),
    bgImage: bg || "",
    overlay: 0.45,
  };
}

function pickBg(root) {
  if (!root.querySelectorAll) return "";
  const styled = [root, ...root.querySelectorAll("[style]")];
  for (const el of styled) {
    const s = (el.getAttribute && el.getAttribute("style")) || "";
    const m = s.match(/background(?:-image)?\s*:\s*url\(\s*['"]?([^'")]+)['"]?\s*\)/i);
    if (m) return m[1];
  }
  const img = root.querySelector("img");
  if (img) return img.getAttribute("src") || "";
  return "";
}

function inferCards(root) {
  if (!root.querySelectorAll) return null;
  // Find the first descendant where children form a similar group of >=2.
  const groups = findSiblingGroup(root);
  const candidates = root.querySelectorAll(
    ".pmi-card, .pmi-col, .pmi-cards > *, [class*='card'], [class*='feature']"
  );
  const items = (groups.length >= 2 ? groups : Array.from(candidates))
    .filter((el) => el.querySelector && (el.querySelector("h2,h3,h4,h5") || text(el).length > 5));
  if (items.length < 2) return null;

  const heading = root.querySelector("h2, h3");
  const built = items.slice(0, 12).map((el) => {
    const t = el.querySelector("h2, h3, h4, h5");
    const p = el.querySelector("p");
    const icon = el.querySelector("i[class*='fa-'], svg, img");
    const iconClass = icon && icon.getAttribute("class");
    const fa = iconClass && (iconClass.match(/fa-[a-z0-9-]+/i) || [])[0];
    return {
      icon: fa || "fa-star",
      title: text(t).slice(0, 80) || "Card",
      text: text(p).slice(0, 240) || "",
    };
  });
  return {
    type: "cards",
    heading: heading && heading !== items[0].querySelector("h2,h3,h4,h5") ? text(heading) : "Highlights",
    columns: Math.min(4, Math.max(2, built.length === 4 ? 4 : built.length === 2 ? 2 : 3)),
    items: built,
  };
}

function groupSimilarChildren(root) {
  if (!root.children) return [];
  const kids = Array.from(root.children);
  if (kids.length < 2) return [];
  const sig = (el) => `${el.tagName}|${(el.getAttribute("class") || "").split(" ").sort().join(".")}`;
  const counts = new Map();
  for (const k of kids) counts.set(sig(k), (counts.get(sig(k)) || 0) + 1);
  let bestSig = "";
  let bestCount = 0;
  for (const [s, c] of counts) {
    if (c > bestCount) { bestSig = s; bestCount = c; }
  }
  if (bestCount < 2) return [];
  return kids.filter((k) => sig(k) === bestSig);
}

// BFS-find the deepest container whose children form a sibling group of >=2 similar kids.
function findSiblingGroup(root, maxDepth = 4) {
  const queue = [{ el: root, depth: 0 }];
  while (queue.length) {
    const { el, depth } = queue.shift();
    const group = groupSimilarChildren(el);
    if (group.length >= 2) return group;
    if (depth < maxDepth && el.children) {
      for (const c of el.children) queue.push({ el: c, depth: depth + 1 });
    }
  }
  return [];
}

function inferTextImage(root) {
  if (!root.querySelector) return null;
  const img = root.querySelector("img");
  const heading = root.querySelector("h2, h3");
  const para = root.querySelector("p");
  if (!img || !heading || !para) return null;
  const cta = root.querySelector("a.pmi-button, a.pmi-button-primary, a[class*='button'], a.btn");
  const imgRect = relativeOrder(root, img, heading);
  return {
    type: "textImage",
    heading: text(heading),
    body: collectParagraphs(root),
    image: img.getAttribute("src") || "",
    imageAlt: img.getAttribute("alt") || "",
    imagePosition: imgRect === "before" ? "left" : "right",
    ctaLabel: text(cta),
    ctaHref: attr(cta, "href"),
  };
}

function relativeOrder(root, a, b) {
  if (!a || !b || !root.compareDocumentPosition) return "after";
  const docPos = a.compareDocumentPosition(b);
  // Following: 0x04
  return docPos & 0x04 ? "before" : "after";
}

function collectParagraphs(root) {
  if (!root.querySelectorAll) return "";
  return Array.from(root.querySelectorAll("p")).map((p) => text(p)).filter(Boolean).join("\n\n");
}

function inferTable(root) {
  if (!root.querySelector) return null;
  const table = root.tagName === "TABLE" ? root : root.querySelector("table");
  if (!table) return null;
  const heading = root.querySelector("h2, h3, caption");
  const headerRow = table.querySelector("thead tr") || table.querySelector("tr");
  const headers = headerRow ? Array.from(headerRow.querySelectorAll("th, td")).map((c) => text(c)) : [];
  const bodyRows = Array.from(table.querySelectorAll("tbody tr"));
  const rows = (bodyRows.length ? bodyRows : Array.from(table.querySelectorAll("tr")).slice(headerRow ? 1 : 0))
    .map((r) => Array.from(r.querySelectorAll("td, th")).map((c) => text(c)));
  return {
    type: "table",
    heading: heading && heading.tagName !== "CAPTION" ? text(heading) : "Data",
    caption: heading && heading.tagName === "CAPTION" ? text(heading) : "",
    headers,
    rows,
  };
}

function inferTestimonial(root) {
  if (!root.querySelector) return null;
  const cls = (root.getAttribute("class") || "").toLowerCase();
  const quotes = root.querySelectorAll("blockquote, [class*='testimonial'], [class*='quote']");
  if (!quotes.length && !/testimonial|quote/.test(cls)) return null;
  const items = Array.from(quotes.length ? quotes : [root]).map((q) => {
    const author = q.querySelector("[class*='author'], cite, footer, small");
    const quoteText = text(q.querySelector("p") || q);
    return {
      quote: quoteText,
      author: text(author),
      role: "",
    };
  });
  if (!items.length) return null;
  const heading = root.querySelector("h2, h3");
  return { type: "testimonial", heading: text(heading) || "Testimonials", items };
}

function inferCta(root) {
  if (!root.querySelector) return null;
  const cls = (root.getAttribute("class") || "").toLowerCase();
  // Strict markers only — "banner" alone is too generic and overlaps with hero.
  const isCta = /(^|\s|-)(cta|callout|call-to-action|promo)(-|\s|$)/.test(cls);
  const buttons = root.querySelectorAll("a.pmi-button, a.pmi-button-primary, a.pmi-button-secondary, a[class*='button'], a.btn");
  // Without a CTA marker, require multiple buttons to qualify.
  if (!isCta && buttons.length < 2) return null;
  const heading = root.querySelector("h2, h3");
  if (!heading) return null;
  const sub = root.querySelector("p");
  const primary = buttons[0];
  const secondary = buttons[1];
  return {
    type: "cta",
    heading: text(heading),
    subheading: text(sub),
    primaryLabel: text(primary),
    primaryHref: attr(primary, "href"),
    secondaryLabel: text(secondary),
    secondaryHref: attr(secondary, "href"),
    bgColor: "var(--pmi-dark)",
  };
}

function fallbackWrapper(root, html) {
  const heading = root.querySelector ? root.querySelector("h1, h2, h3") : null;
  return {
    type: "gdlr-wrapper",
    heading: text(heading),
    rawHTML: html,
    wrapperClass: (root.getAttribute && root.getAttribute("class")) || "",
    wrapperId: (root.getAttribute && root.getAttribute("id")) || "",
  };
}

function blockInfer({ root }, { html } = {}) {
  const candidates = [
    inferHero,
    inferCta,
    inferTestimonial,
    inferTable,
    inferTextImage,
    inferCards,
  ];
  for (const fn of candidates) {
    try {
      const out = fn(root);
      if (out) return { block: out, matched: true, kind: out.type };
    } catch {
      // Inference is best-effort. Continue.
    }
  }
  return { block: fallbackWrapper(root, html || (root.outerHTML || "")), matched: false, kind: "gdlr-wrapper" };
}

module.exports = { blockInfer };
