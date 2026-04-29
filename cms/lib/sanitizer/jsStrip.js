// jsStrip.js — pure: classify and drop inline JS. Recipe-match common patterns.
// Inline JS already removed from the AST during parse(); this stage just classifies + reports.

const RECIPES = [
  { id: "jquery-hover", match: /\$\(.+?\).hover\s*\(/i, replacement: "css :hover" },
  { id: "jquery-fadein", match: /\.fadeIn\s*\(/i, replacement: "css transition opacity" },
  { id: "jquery-fadeout", match: /\.fadeOut\s*\(/i, replacement: "css transition opacity" },
  { id: "jquery-toggle", match: /\.toggleClass\s*\(/i, replacement: "vanilla classList.toggle (manual port)" },
  { id: "smooth-scroll", match: /scrollTo|scrollIntoView/i, replacement: "css scroll-behavior: smooth" },
  { id: "carousel", match: /slick|swiper|owlCarousel|flickity/i, replacement: "manual port required" },
  { id: "gtm", match: /dataLayer|googletagmanager/i, replacement: "drop — analytics is global" },
  { id: "fb-pixel", match: /fbq\s*\(/i, replacement: "drop — analytics is global" },
];

function jsStrip({ inlineJs }) {
  const dropped = [];
  for (const item of inlineJs || []) {
    const code = item.code || "";
    let matched = null;
    for (const r of RECIPES) {
      if (r.match.test(code)) {
        matched = r;
        break;
      }
    }
    dropped.push({
      src: item.src,
      inlineOn: item.inlineOn || null,
      recipe: matched ? matched.id : null,
      replacement: matched ? matched.replacement : "manual review",
      excerpt: code.slice(0, 120),
    });
  }
  return { dropped };
}

module.exports = { jsStrip, RECIPES };
