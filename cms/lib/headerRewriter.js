// Surgical nav splicer: parses components/header.html, locates the
// <ul class="pmi-nav-menu"> block by string markers, and replaces only
// its innerHTML from a _nav.json model. Everything outside the menu
// (comments, whitespace, other bars) stays byte-stable.

const fs = require("fs");
const path = require("path");

const UL_OPEN_RE = /<ul\b[^>]*class=["'][^"']*\bpmi-nav-menu\b[^"']*["'][^>]*>/i;
const UL_CLOSE_STR = "</ul>";

function findUlBounds(src) {
  const openMatch = src.match(UL_OPEN_RE);
  if (!openMatch) return null;
  const start = openMatch.index + openMatch[0].length;
  // Find matching </ul> respecting nesting.
  let depth = 1;
  let i = start;
  while (i < src.length && depth > 0) {
    const nextOpen = src.toLowerCase().indexOf("<ul", i);
    const nextClose = src.toLowerCase().indexOf("</ul", i);
    if (nextClose === -1) return null;
    if (nextOpen !== -1 && nextOpen < nextClose) {
      depth++;
      i = nextOpen + 3;
    } else {
      depth--;
      if (depth === 0) {
        return {
          before: src.slice(0, openMatch.index + openMatch[0].length),
          inner: src.slice(openMatch.index + openMatch[0].length, nextClose),
          after: src.slice(nextClose),
        };
      }
      i = nextClose + 4;
    }
  }
  return null;
}

function escHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);
}

function renderMenu(nav) {
  // nav = { items: [{ label, href?, children?: [{label, href}] }] }
  const lines = [];
  for (const item of nav.items || []) {
    const hasChildren = Array.isArray(item.children) && item.children.length;
    lines.push("        <li class=\"pmi-nav-item" + (hasChildren ? " pmi-nav-has-dropdown" : "") + "\">");
    if (hasChildren) {
      lines.push("          <a href=\"" + escHtml(item.href || "#") + "\" class=\"pmi-nav-link\">" + escHtml(item.label) + " <i class=\"fa fa-chevron-down\"></i></a>");
      lines.push("          <ul class=\"pmi-nav-dropdown\">");
      for (const c of item.children) {
        lines.push("            <li><a href=\"" + escHtml(c.href) + "\">" + escHtml(c.label) + "</a></li>");
      }
      lines.push("          </ul>");
    } else {
      lines.push("          <a href=\"" + escHtml(item.href || "#") + "\" class=\"pmi-nav-link\">" + escHtml(item.label) + "</a>");
    }
    lines.push("        </li>");
  }
  return "\n" + lines.join("\n") + "\n      ";
}

function parseExistingMenu(innerHtml) {
  // Very simple li parser — returns { items: [...] } best-effort.
  // We only need this for seeding _nav.json the first time.
  const items = [];
  const liRe = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
  // Split top-level <li> by removing nested-<ul> li first — easier: walk with depth.
  let depth = 0, buf = "", liBuf = "", inLi = false, capturing = false;
  let out = [];
  let i = 0;
  while (i < innerHtml.length) {
    const open = innerHtml.toLowerCase().indexOf("<li", i);
    const close = innerHtml.toLowerCase().indexOf("</li", i);
    if (open === -1 && close === -1) break;
    // naive: pull each top-level <li>..</li> pair
    break;
  }
  // Fallback: regex to pull each <li> at the outer level by balancing.
  let pos = 0;
  while (pos < innerHtml.length) {
    const liOpen = innerHtml.toLowerCase().indexOf("<li", pos);
    if (liOpen === -1) break;
    // find matching </li> at same depth
    let d = 0, p = liOpen;
    while (p < innerHtml.length) {
      const nextOpen = innerHtml.toLowerCase().indexOf("<li", p + 1);
      const nextClose = innerHtml.toLowerCase().indexOf("</li", p + 1);
      if (nextClose === -1) break;
      if (nextOpen !== -1 && nextOpen < nextClose) {
        d++;
        p = nextOpen;
      } else {
        if (d === 0) {
          // whole <li> ends at nextClose + </li>
          const liEnd = nextClose + "</li>".length;
          const block = innerHtml.slice(liOpen, liEnd);
          out.push(block);
          pos = liEnd;
          break;
        } else {
          d--;
          p = nextClose;
        }
      }
    }
    if (d !== 0) break;
  }

  for (const block of out) {
    // Top-level <a href="..">Label</a> — grab the first anchor before any <ul>
    const ulIdx = block.toLowerCase().indexOf("<ul");
    const headBlock = ulIdx === -1 ? block : block.slice(0, ulIdx);
    const aMatch = headBlock.match(/<a\b[^>]*href=["']([^"']*)["'][^>]*>([\s\S]*?)<\/a>/i);
    if (!aMatch) continue;
    const label = aMatch[2].replace(/<[^>]+>/g, "").trim();
    const href = aMatch[1];
    const item = { label, href };
    if (ulIdx !== -1) {
      const children = [];
      const subBlock = block.slice(ulIdx);
      const childLiRe = /<li[^>]*>([\s\S]*?)<\/li>/gi;
      let cm;
      while ((cm = childLiRe.exec(subBlock))) {
        const ca = cm[1].match(/<a\b[^>]*href=["']([^"']*)["'][^>]*>([\s\S]*?)<\/a>/i);
        if (ca) {
          children.push({ label: ca[2].replace(/<[^>]+>/g, "").trim(), href: ca[1] });
        }
      }
      if (children.length) item.children = children;
    }
    items.push(item);
  }
  return { items };
}

function readHeader(rootDir) {
  return fs.readFileSync(path.join(rootDir, "components", "header.html"), "utf8");
}

function rewriteHeader(rootDir, nav) {
  const src = readHeader(rootDir);
  const bounds = findUlBounds(src);
  if (!bounds) throw new Error("could not locate <ul class=\"pmi-nav-menu\">");
  const nextInner = renderMenu(nav);
  const next = bounds.before + nextInner + bounds.after;
  return next;
}

function seedNavFromHeader(rootDir) {
  const src = readHeader(rootDir);
  const bounds = findUlBounds(src);
  if (!bounds) throw new Error("could not locate <ul class=\"pmi-nav-menu\">");
  return parseExistingMenu(bounds.inner);
}

module.exports = { rewriteHeader, seedNavFromHeader };
