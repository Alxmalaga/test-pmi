// block-library.js — Catalog of available block types with schemas and defaults.
// Each block: { type, label, icon, description, defaults, fields }

export const BLOCK_TYPES = {
  hero: {
    type: "hero",
    label: "Hero",
    icon: "fa-image",
    description: "Full-width hero with background image, headline and CTA button",
    defaults: () => ({
      type: "hero",
      heading: "Your Headline Here",
      subheading: "A compelling subtitle that supports your main message.",
      ctaLabel: "Get Started",
      ctaHref: "/contact/",
      bgImage: "/images/web/header/exploracion-mienra%20(1).jpeg",
      overlay: 0.45,
    }),
    fields: [
      { key: "heading",    label: "Heading",       widget: "text" },
      { key: "subheading", label: "Subheading",    widget: "textarea" },
      { key: "ctaLabel",   label: "CTA Label",     widget: "text" },
      { key: "ctaHref",    label: "CTA Link",      widget: "text" },
      { key: "bgImage",    label: "Background",    widget: "image" },
      { key: "overlay",    label: "Overlay (0-1)", widget: "number" },
    ],
  },

  cards: {
    type: "cards",
    label: "Cards Grid",
    icon: "fa-th-large",
    description: "Responsive grid of feature cards with icon, title and text",
    defaults: () => ({
      type: "cards",
      heading: "Key Features",
      columns: 3,
      items: [
        { icon: "fa-star",       title: "Feature One",   text: "Short description of this feature." },
        { icon: "fa-bolt",       title: "Feature Two",   text: "Short description of this feature." },
        { icon: "fa-shield",     title: "Feature Three", text: "Short description of this feature." },
      ],
    }),
    fields: [
      { key: "heading", label: "Section heading", widget: "text" },
      { key: "columns", label: "Columns (2-4)",   widget: "number" },
      { key: "items",   label: "Cards",            widget: "repeater", itemSchema: [
        { key: "icon",  label: "FA Icon class", widget: "text" },
        { key: "title", label: "Card title",    widget: "text" },
        { key: "text",  label: "Card text",     widget: "textarea" },
      ]},
    ],
  },

  textImage: {
    type: "textImage",
    label: "Text + Image",
    icon: "fa-columns",
    description: "Two-column section: rich text on one side, image on the other",
    defaults: () => ({
      type: "textImage",
      heading: "Section Title",
      body: "Add your content here. This supports multiple paragraphs.",
      image: "/images/web/header/exploracion-mienra%20(1).jpeg",
      imageAlt: "Section image",
      imagePosition: "right",
      ctaLabel: "",
      ctaHref: "",
    }),
    fields: [
      { key: "heading",       label: "Heading",          widget: "text" },
      { key: "body",          label: "Body text",        widget: "textarea" },
      { key: "image",         label: "Image",            widget: "image" },
      { key: "imageAlt",      label: "Image alt text",   widget: "text" },
      { key: "imagePosition", label: "Image position",   widget: "select", options: ["right", "left"] },
      { key: "ctaLabel",      label: "CTA Label",        widget: "text" },
      { key: "ctaHref",       label: "CTA Link",         widget: "text" },
    ],
  },

  table: {
    type: "table",
    label: "Data Table",
    icon: "fa-table",
    description: "Financial or data table with headers and rows",
    defaults: () => ({
      type: "table",
      heading: "Financial Summary",
      caption: "",
      headers: ["Item", "Value", "Notes"],
      rows: [
        ["Revenue",    "S/. 1,200,000", "Annual projection"],
        ["EBITDA",     "S/. 420,000",   "35% margin"],
        ["IRR",        "28%",           "5-year horizon"],
      ],
    }),
    fields: [
      { key: "heading", label: "Table heading", widget: "text" },
      { key: "caption", label: "Caption",       widget: "text" },
      { key: "headers", label: "Column headers (comma-separated)", widget: "csv" },
      { key: "rows",    label: "Rows",          widget: "tableRows" },
    ],
  },

  testimonial: {
    type: "testimonial",
    label: "Testimonials",
    icon: "fa-quote-left",
    description: "One or more testimonial quotes with author name and role",
    defaults: () => ({
      type: "testimonial",
      heading: "What Our Partners Say",
      items: [
        { quote: "An outstanding opportunity with a solid team behind it.", author: "John Smith", role: "CEO, Acme Capital" },
        { quote: "The due diligence and financial modeling gave us confidence.", author: "María Rodríguez", role: "CFO, Inversiones Andinas" },
      ],
    }),
    fields: [
      { key: "heading", label: "Section heading", widget: "text" },
      { key: "items",   label: "Testimonials",    widget: "repeater", itemSchema: [
        { key: "quote",  label: "Quote",       widget: "textarea" },
        { key: "author", label: "Author name", widget: "text" },
        { key: "role",   label: "Role / org",  widget: "text" },
      ]},
    ],
  },

  cta: {
    type: "cta",
    label: "CTA Banner",
    icon: "fa-bullhorn",
    description: "Full-width call-to-action banner with heading and one or two buttons",
    defaults: () => ({
      type: "cta",
      heading: "Ready to invest?",
      subheading: "Join our network of investors and explore verified opportunities.",
      primaryLabel: "Contact Us",
      primaryHref: "/contact/",
      secondaryLabel: "View Prospectus",
      secondaryHref: "/prospectus/",
      bgColor: "#0e2340",
    }),
    fields: [
      { key: "heading",        label: "Heading",         widget: "text" },
      { key: "subheading",     label: "Subheading",      widget: "textarea" },
      { key: "primaryLabel",   label: "Primary CTA",     widget: "text" },
      { key: "primaryHref",    label: "Primary link",    widget: "text" },
      { key: "secondaryLabel", label: "Secondary CTA",   widget: "text" },
      { key: "secondaryHref",  label: "Secondary link",  widget: "text" },
      { key: "bgColor",        label: "Background color",widget: "text" },
    ],
  },

  gdlrWrapper: {
    type: "gdlr-wrapper",
    label: "Raw HTML (gdlr-core)",
    icon: "fa-code",
    description: "Raw HTML wrapper — preserves original gdlr-core markup exactly as imported",
    defaults: () => ({
      type: "gdlr-wrapper",
      heading: "",
      rawHTML: "",
      wrapperClass: "",
      wrapperId: "",
    }),
    fields: [
      { key: "heading",      label: "Heading (label only)", widget: "text" },
      { key: "rawHTML",      label: "Raw HTML content",    widget: "code" },
      { key: "wrapperClass", label: "Wrapper CSS class",   widget: "text" },
      { key: "wrapperId",    label: "Wrapper ID",          widget: "text" },
    ],
  },
};

export const BLOCK_ORDER = ["hero", "cards", "textImage", "table", "testimonial", "cta", "gdlrWrapper"];

/** Return a fresh block instance for a given type */
export function createBlock(type) {
  const def = BLOCK_TYPES[type];
  if (!def) throw new Error("Unknown block type: " + type);
  return { ...def.defaults(), _id: crypto.randomUUID() };
}

/** Infer block type from a parsed HTML element (used by html-parser.js) */
export function inferBlockType(el) {
  const cls = (el.className || "").toLowerCase();
  const tag = el.tagName.toLowerCase();

  // gdlr-core detection
  if (cls.includes("gdlr-core-pbf-wrapper")) return "gdlr-wrapper";
  if (cls.includes("gdlr-core-title-item")) return "textImage";
  if (cls.includes("gdlr-core-text-box-item")) return "textImage";

  // Standard detection
  if (cls.includes("hero") || cls.includes("banner") && el.querySelector("h1,h2")) return "hero";
  if (cls.includes("card") || cls.includes("feature") || cls.includes("grid")) return "cards";
  if (cls.includes("cta") || cls.includes("callout") || cls.includes("action")) return "cta";
  if (cls.includes("testimonial") || cls.includes("quote")) return "testimonial";
  if (tag === "table" || el.querySelector("table")) return "table";
  if (el.querySelector("img") && el.querySelector("p,p,h2,h3")) return "textImage";
  return null;
}
