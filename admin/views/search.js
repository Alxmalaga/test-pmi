// views/search.js — Global content search (#/search)
// MiniSearch-backed inverted index across pages, templates, navigation.
// Ranked, fuzzy, deep-links to the matched field.

import { el, toast } from "../ui.js";
import { loadIndex, search, deepLink, invalidate } from "../search-index.js";

const KIND_META = {
  page:     { icon: "fa-file-text-o", color: "#3b82f6", label: "Page" },
  template: { icon: "fa-clone",       color: "#a855f7", label: "Template" },
  linked:   { icon: "fa-link",        color: "#0ea5e9", label: "Linked" },
  nav:      { icon: "fa-bars",        color: "#10b981", label: "Nav" },
};

export async function render(main) {
  main.innerHTML = "";
  main.appendChild(el("h1", { class: "cms-h1" }, [el("i", { class: "fa fa-search" }), " Global Search"]));
  main.appendChild(
    el("p", { class: "cms-note" },
      "Search across all page content, templates, blocks, and navigation. Fuzzy match + ranked results.")
  );

  const searchInput = el("input", {
    class: "cms-search",
    type: "text",
    placeholder: "Search… (queries with typos still work)",
    style: "font-size:1rem;padding:.75rem;",
    oninput: debounce(doSearch, 200),
  });
  main.appendChild(searchInput);

  const filters = { page: true, template: true, nav: true, linked: true };
  const filterBar = el("div", { style: "display:flex;gap:.5rem;margin:.5rem 0 1rem;flex-wrap:wrap;align-items:center;" });
  for (const kind of ["page", "template", "linked", "nav"]) {
    const meta = KIND_META[kind];
    const btn = el("button", {
      class: "cms-btn" + (filters[kind] ? " cms-btn-primary" : ""),
      onclick: () => {
        filters[kind] = !filters[kind];
        btn.className = "cms-btn" + (filters[kind] ? " cms-btn-primary" : "");
        doSearch();
      },
    }, [el("i", { class: "fa " + meta.icon }), " " + meta.label]);
    filterBar.appendChild(btn);
  }
  const refreshBtn = el("button", {
    class: "cms-btn cms-btn-ghost",
    style: "margin-left:auto;",
    title: "Rebuild the search index from current content",
    onclick: async () => {
      invalidate();
      statusEl.textContent = "Rebuilding index…";
      await loadIndex({ force: true });
      await doSearch();
      updateStatus();
    },
  }, [el("i", { class: "fa fa-refresh" }), " Rebuild index"]);
  filterBar.appendChild(refreshBtn);
  main.appendChild(filterBar);

  const statusEl = el("p", { class: "cms-note", style: "margin:0 0 .75rem;font-size:.8rem;" }, "Loading index…");
  main.appendChild(statusEl);

  const resultsEl = el("div", { id: "search-results" });
  main.appendChild(resultsEl);

  searchInput.focus();

  // Warm the index up front so the first keypress is instant.
  let indexInfo = null;
  try {
    indexInfo = await loadIndex();
    updateStatus();
  } catch (err) {
    statusEl.textContent = "Index unavailable: " + err.message;
    toast("Could not build search index: " + err.message, { error: true });
  }

  function updateStatus() {
    if (!indexInfo) return;
    const { counts, recordCount } = indexInfo;
    const parts = [];
    if (counts.pages)     parts.push(counts.pages + " pages");
    if (counts.templates) parts.push(counts.templates + " templates");
    if (counts.nav)       parts.push("navigation");
    statusEl.textContent = `Indexed ${recordCount} fields across ${parts.join(", ") || "no sources"}.`;
  }

  async function doSearch() {
    const q = searchInput.value.trim();
    resultsEl.innerHTML = "";

    if (!q) {
      resultsEl.appendChild(el("p", { class: "cms-note" }, "Start typing to search…"));
      return;
    }

    let hits;
    try {
      const activeKinds = Object.entries(filters).filter(([, v]) => v).map(([k]) => k);
      hits = await search(q, { kinds: activeKinds, limit: 80 });
    } catch (err) {
      resultsEl.appendChild(el("p", { class: "cms-note", style: "color:#dc2626;" }, "Search failed: " + err.message));
      return;
    }

    if (!hits.length) {
      resultsEl.appendChild(el("div", { class: "cms-card" }, [
        el("p", { class: "cms-note" }, `No results for "${q}".`)
      ]));
      return;
    }

    // Group by parent (slug or template id) for compact display.
    const groups = new Map();
    for (const hit of hits) {
      const key = hit.kind + ":" + hit.parentId;
      if (!groups.has(key)) groups.set(key, { kind: hit.kind, parentId: hit.parentId, hits: [], topScore: hit.score });
      groups.get(key).hits.push(hit);
    }
    const ordered = [...groups.values()].sort((a, b) => b.topScore - a.topScore);

    resultsEl.appendChild(el("p", { class: "cms-note", style: "margin-bottom:.75rem;" },
      `${hits.length} match${hits.length !== 1 ? "es" : ""} across ${ordered.length} item${ordered.length !== 1 ? "s" : ""}`));

    for (const group of ordered) {
      const meta = KIND_META[group.kind] || KIND_META.page;
      const card = el("div", { class: "cms-card search-result-card", style: "margin-bottom:.75rem;" });

      const hdr = el("div", { style: "display:flex;justify-content:space-between;align-items:center;margin-bottom:.5rem;" }, [
        el("div", { style: "display:flex;align-items:center;gap:.5rem;" }, [
          el("i", { class: "fa " + meta.icon, style: "color:" + meta.color }),
          el("strong", {}, group.parentId),
          el("span", { style: "font-size:.7rem;color:#6b7280;text-transform:uppercase;letter-spacing:.04em;" }, meta.label),
        ]),
        el("a", {
          class: "cms-btn",
          href: deepLink(group.hits[0]),
        }, [el("i", { class: "fa fa-arrow-right" }), " Open"]),
      ]);
      card.appendChild(hdr);

      const hitList = el("div", { style: "display:flex;flex-direction:column;gap:.35rem;" });
      for (const hit of group.hits.slice(0, 6)) {
        const link = el("a", {
          class: "search-hit",
          href: deepLink(hit),
          style: "display:flex;gap:.5rem;align-items:baseline;text-decoration:none;color:inherit;padding:.25rem .5rem;border-radius:4px;",
          onmouseover: (e) => { e.currentTarget.style.background = "#f3f4f6"; },
          onmouseout:  (e) => { e.currentTarget.style.background = "transparent"; },
        }, [
          el("span", { class: "search-hit-field", style: "font-family:monospace;font-size:.7rem;color:#6b7280;flex:0 0 auto;" }, hit.fieldPath || "(root)"),
          el("span", { class: "search-hit-excerpt", html: highlight(hit.text, q) }),
        ]);
        hitList.appendChild(link);
      }
      if (group.hits.length > 6) {
        hitList.appendChild(el("div", { style: "font-size:.75rem;color:#6b7280;padding-left:.5rem;" }, `+${group.hits.length - 6} more matches`));
      }
      card.appendChild(hitList);
      resultsEl.appendChild(card);
    }
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function highlight(text, q) {
  const terms = q.split(/\s+/).filter(Boolean);
  let out = esc(text);
  for (const t of terms) {
    const re = new RegExp("(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "ig");
    out = out.replace(re, '<mark style="background:#fef08a;border-radius:2px;">$1</mark>');
  }
  // Truncate to ~200 chars around first <mark>
  const idx = out.indexOf("<mark");
  if (idx > 80) {
    out = "…" + out.slice(idx - 60);
  }
  if (out.length > 240) {
    out = out.slice(0, 240) + "…";
  }
  return out;
}

function esc(str) {
  return String(str || "").replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}
