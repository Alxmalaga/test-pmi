// views/search.js — Global content search (#/search)
// Searches across all page fields, block content, and navigation.

import { api } from "../api.js";
import { el, toast } from "../ui.js";

export async function render(main) {
  main.innerHTML = "";
  main.appendChild(el("h1", { class: "cms-h1" }, [el("i", { class: "fa fa-search" }), " Global Search"]));
  main.appendChild(el("p", { class: "cms-note" }, "Search across all page content, block text, and navigation labels."));

  const searchInput = el("input", {
    class: "cms-search",
    type: "text",
    placeholder: "Search pages, blocks, content… (press Enter)",
    style: "font-size:1rem;padding:.75rem;",
    oninput: debounce(doSearch, 300),
  });
  main.appendChild(searchInput);

  const filterBar = el("div", { style: "display:flex;gap:.5rem;margin-bottom:1rem;flex-wrap:wrap;" });
  const filters = { pages: true, blocks: true, nav: true };
  ["pages", "blocks", "nav"].forEach(f => {
    const btn = el("button", {
      class: "cms-btn" + (filters[f] ? " cms-btn-primary" : ""),
      onclick: () => { filters[f] = !filters[f]; btn.className = "cms-btn" + (filters[f] ? " cms-btn-primary" : ""); doSearch(); },
    }, [el("i", { class: f === "pages" ? "fa fa-file-text-o" : f === "blocks" ? "fa fa-cubes" : "fa fa-bars" }), " " + f.charAt(0).toUpperCase() + f.slice(1)]);
    filterBar.appendChild(btn);
  });
  main.appendChild(filterBar);

  const resultsEl = el("div", { id: "search-results" });
  main.appendChild(resultsEl);

  searchInput.focus();

  // Pre-load all pages for search
  let allPages = [];
  let navData = null;
  try {
    const { items } = await api.listPages();
    allPages = await Promise.all(items.map(p => api.getPage(p.slug).catch(() => null)));
    allPages = allPages.filter(Boolean);
    navData = await api.getNav().catch(() => null);
  } catch (err) {
    toast("Could not load content: " + err.message, { error: true });
  }

  async function doSearch() {
    const q = searchInput.value.trim().toLowerCase();
    resultsEl.innerHTML = "";

    if (!q) {
      resultsEl.appendChild(el("p", { class: "cms-note" }, "Start typing to search…"));
      return;
    }

    const results = [];

    // ── Search pages ──────────────────────────────────────────────────────
    if (filters.pages) {
      for (const page of allPages) {
        const hits = [];
        const slug = page.slug || "";

        // Search all string fields
        for (const [key, value] of Object.entries(page)) {
          if (typeof value !== "string" || !value) continue;
          if (key === "slug" || key === "theme") continue;
          const idx = value.toLowerCase().indexOf(q);
          if (idx >= 0) {
            hits.push({ field: key, excerpt: excerpt(value, idx, q.length) });
          }
        }

        // Search i18n
        if (page.i18n) {
          for (const [lang, fields] of Object.entries(page.i18n)) {
            for (const [key, value] of Object.entries(fields)) {
              if (typeof value !== "string" || !value) continue;
              const idx = value.toLowerCase().indexOf(q);
              if (idx >= 0) {
                hits.push({ field: `${lang}.${key}`, excerpt: excerpt(value, idx, q.length) });
              }
            }
          }
        }

        if (hits.length) {
          results.push({ type: "page", slug, title: page.title || slug, hits });
        }
      }
    }

    // ── Search blocks ─────────────────────────────────────────────────────
    if (filters.blocks) {
      for (const page of allPages) {
        if (!Array.isArray(page.blocks)) continue;
        const slug = page.slug || "";
        const blockHits = [];

        page.blocks.forEach((block, bi) => {
          for (const [key, value] of Object.entries(block)) {
            if (typeof value !== "string" || !value) continue;
            const idx = value.toLowerCase().indexOf(q);
            if (idx >= 0) {
              blockHits.push({ field: `block[${bi}].${key}`, blockType: block.type, excerpt: excerpt(value, idx, q.length) });
            }
          }
        });

        if (blockHits.length) {
          results.push({ type: "block", slug, title: page.title || slug, hits: blockHits });
        }
      }
    }

    // ── Search navigation ─────────────────────────────────────────────────
    if (filters.nav && navData?.items) {
      const navHits = [];
      const searchNav = (items, depth = 0) => {
        for (const item of items || []) {
          const labelIdx = (item.label || "").toLowerCase().indexOf(q);
          const hrefIdx  = (item.href || "").toLowerCase().indexOf(q);
          if (labelIdx >= 0) navHits.push({ field: "label", depth, excerpt: excerpt(item.label, labelIdx, q.length) });
          if (hrefIdx >= 0)  navHits.push({ field: "href",  depth, excerpt: excerpt(item.href, hrefIdx, q.length) });
          if (item.children) searchNav(item.children, depth + 1);
        }
      };
      searchNav(navData.items);
      if (navHits.length) {
        results.push({ type: "nav", slug: null, title: "Navigation", hits: navHits });
      }
    }

    // ── Render results ────────────────────────────────────────────────────
    if (!results.length) {
      resultsEl.appendChild(el("div", { class: "cms-card" }, [
        el("p", { class: "cms-note" }, `No results for "${q}".`)
      ]));
      return;
    }

    const summary = el("p", { class: "cms-note", style: "margin-bottom:.75rem;" },
      results.length + " result" + (results.length !== 1 ? "s" : "") + " for "" + q + """);
    resultsEl.appendChild(summary);

    for (const result of results) {
      const card = el("div", { class: "cms-card search-result-card", style: "margin-bottom:.75rem;" });

      // Header
      const typeIcon = { page: "fa-file-text-o", block: "fa-cubes", nav: "fa-bars" }[result.type];
      const typeColor = { page: "#3b82f6", block: "#8b5cf6", nav: "#10b981" }[result.type];
      const hdr = el("div", { style: "display:flex;justify-content:space-between;align-items:center;margin-bottom:.5rem;" }, [
        el("div", { style: "display:flex;align-items:center;gap:.5rem;" }, [
          el("i", { class: "fa " + typeIcon, style: "color:" + typeColor }),
          el("strong", {}, result.title),
          result.slug ? el("span", { style: "font-size:.75rem;color:#6b7280;font-family:monospace;" }, result.slug) : null,
        ]),
        result.slug ? el("a", {
          class: "cms-btn",
          href: result.type === "block" ? "#/page/" + result.slug + "?tab=blocks" : "#/page/" + result.slug,
        }, [el("i", { class: "fa fa-pencil" }), " Edit"]) :
        result.type === "nav" ? el("a", { class: "cms-btn", href: "#/nav" }, [el("i", { class: "fa fa-bars" }), " Edit nav"]) : null,
      ]);
      card.appendChild(hdr);

      // Hits
      const hitList = el("div", { style: "display:flex;flex-direction:column;gap:.35rem;" });
      for (const hit of result.hits.slice(0, 5)) {
        hitList.appendChild(el("div", { class: "search-hit" }, [
          el("span", { class: "search-hit-field" }, hit.field + ": "),
          el("span", { class: "search-hit-excerpt", html: hit.excerpt }),
        ]));
      }
      if (result.hits.length > 5) {
        hitList.appendChild(el("div", { style: "font-size:.75rem;color:#6b7280;" }, `+${result.hits.length - 5} more matches`));
      }
      card.appendChild(hitList);

      resultsEl.appendChild(card);
    }
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function excerpt(text, idx, qLen, context = 40) {
  const start = Math.max(0, idx - context);
  const end   = Math.min(text.length, idx + qLen + context);
  const pre   = start > 0 ? "…" : "";
  const post  = end < text.length ? "…" : "";
  const before = esc(text.slice(start, idx));
  const match  = `<mark style="background:#fef08a;border-radius:2px;">${esc(text.slice(idx, idx + qLen))}</mark>`;
  const after  = esc(text.slice(idx + qLen, end));
  return pre + before + match + after + post;
}

function esc(str) {
  return String(str || "").replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
