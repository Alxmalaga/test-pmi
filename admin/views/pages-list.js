import { api } from "../api.js";
import { el, showDiff, toast } from "../ui.js";

export async function render(main) {
  main.innerHTML = "";
  main.appendChild(el("h1", { class: "cms-h1" }, "Pages"));

  // ── Tabs: CMS Pages | Static Pages ─────────────────────────────────────────
  const tabBar = el("div", { class: "bb-tab-bar", style: "margin-bottom:1rem;" });
  const cmsTab = el("button", { class: "bb-tab is-active", onclick: () => switchTab("cms") }, "CMS Pages");
  const staticTab = el("button", { class: "bb-tab", onclick: () => switchTab("static") }, "Static Pages (pages/)");
  tabBar.appendChild(cmsTab);
  tabBar.appendChild(staticTab);
  main.appendChild(tabBar);

  const search = el("input", {
    class: "cms-search",
    type: "text",
    placeholder: "Filter by slug, title or theme…",
    oninput: () => paint(),
  });
  main.appendChild(search);

  // Migrate All button (shown in static tab)
  const migrateAllBtn = el("button", {
    class: "cms-btn",
    style: "margin-bottom:.75rem;border-color:#059669;color:#059669;display:none;",
    onclick: migrateAll,
  }, [el("i", { class: "fa fa-arrow-right" }), " Migrate ALL static pages to CMS"]);
  main.appendChild(migrateAllBtn);

  const grid = el("div", { class: "cms-grid cms-grid-2" });
  main.appendChild(grid);

  const [{ items: cmsItems }, { items: staticItems }] = await Promise.all([
    api.listPages(),
    api.listStaticPages(),
  ]);

  let currentTab = "cms";

  function switchTab(tab) {
    currentTab = tab;
    cmsTab.classList.toggle("is-active", tab === "cms");
    staticTab.classList.toggle("is-active", tab === "static");
    migrateAllBtn.style.display = tab === "static" && staticItems.length > 0 ? "inline-flex" : "none";
    search.placeholder = tab === "cms"
      ? "Filter by slug, title or theme…"
      : "Filter static pages by slug or title…";
    paint();
  }

  function paint() {
    const q = search.value.trim().toLowerCase();
    grid.innerHTML = "";

    const items = currentTab === "cms" ? cmsItems : staticItems;

    for (const p of items) {
      const hay = (p.slug + " " + p.title + " " + (p.theme || "")).toLowerCase();
      if (q && !hay.includes(q)) continue;

      if (currentTab === "cms") {
        // CMS page tile — links to page editor
        const chips = [];
        if (p.isHome) chips.push(el("span", { class: "cms-theme-chip", style: "background:#fef3c7;color:#92400e;" }, "Home"));
        if (p.theme) chips.push(el("span", { class: "cms-theme-chip" }, p.theme));
        grid.appendChild(
          el("a", { class: "cms-page-tile", href: "#/page/" + p.slug }, [
            el("div", { class: "cms-page-tile-title" }, p.title),
            el("div", { class: "cms-page-tile-slug" }, p.slug),
            chips.length ? el("div", { style: "display:flex;gap:.25rem;margin-top:.25rem;" }, chips) : null,
          ])
        );
      } else {
        // Static page tile — shows path + migrate button
        const tile = el("div", { class: "cms-page-tile", style: "cursor:default;" }, [
          el("div", { style: "display:flex;align-items:center;justify-content:space-between;gap:.5rem;" }, [
            el("div", { style: "flex:1;min-width:0;" }, [
              el("div", { class: "cms-page-tile-title" }, p.title),
              el("div", { class: "cms-page-tile-slug" }, p.slug),
            ]),
            el("span", { class: "cms-theme-chip", style: "background:#e0e7ff;color:#3730a3;flex-shrink:0;" }, "static"),
          ]),
          el("div", { style: "display:flex;gap:.5rem;margin-top:.5rem;align-items:center;" }, [
            el("a", { class: "cms-btn", style: "font-size:.75rem;padding:.2rem .6rem;", href: p.path, target: "_blank" }, [
              el("i", { class: "fa fa-external-link" }), " View",
            ]),
            el("button", {
              class: "cms-btn",
              style: "font-size:.75rem;padding:.2rem .6rem;border-color:#059669;color:#059669;",
              onclick: () => migratePage(p),
            }, [
              el("i", { class: "fa fa-arrow-right" }), " Migrate to CMS",
            ]),
          ]),
        ]);
        grid.appendChild(tile);
      }
    }

    if (grid.children.length === 0) {
      grid.appendChild(el("p", { class: "cms-note" }, "No pages match."));
    }
  }

  async function migratePage(p) {
    if (!confirm(`Migrate "${p.title}" to CMS?\n\nThis will:\n1. Create a content JSON entry\n2. Replace the hardcoded HTML with a CMS-managed shell\n\nThe page content will need to be re-added via the page editor.`)) return;
    try {
      const { token, changes } = await api.migrateStaticPage(p.slug);
      const ok = await showDiff("Migrate: " + p.title, changes);
      if (!ok) return;
      await api.confirm(token);
      toast("Page migrated to CMS: " + p.title);
      // Reload to refresh both lists
      const [cmsRes, staticRes] = await Promise.all([api.listPages(), api.listStaticPages()]);
      cmsItems.length = 0; cmsItems.push(...cmsRes.items);
      staticItems.length = 0; staticItems.push(...staticRes.items);
      paint();
    } catch (err) {
      toast("Migration failed: " + err.message, { error: true });
    }
  }

  async function migrateAll() {
    const count = staticItems.length;
    if (!confirm(`Migrate ALL ${count} static pages to CMS?\n\nThis will:\n1. Create content JSON entries for each page\n2. Replace hardcoded HTML with CMS-managed shells\n\nPage content will need to be re-added via the page editor.\n\nThis is a bulk operation — each page will need individual confirmation.`)) return;
    try {
      const { migrated } = await api.migrateAllStaticPages();
      const ready = migrated.filter(m => m.status === "ready");
      const skipped = migrated.filter(m => m.status === "skipped");
      let migratedCount = 0;
      for (const m of ready) {
        const ok = await showDiff("Migrate: " + m.slug, m.changes);
        if (!ok) continue;
        await api.confirm(m.token);
        migratedCount++;
      }
      toast(`Migrated ${migratedCount} page(s) to CMS${skipped.length > 0 ? ` (${skipped.length} already in CMS)` : ""}`);
      // Reload
      const [cmsRes, staticRes] = await Promise.all([api.listPages(), api.listStaticPages()]);
      cmsItems.length = 0; cmsItems.push(...cmsRes.items);
      staticItems.length = 0; staticItems.push(...staticRes.items);
      paint();
    } catch (err) {
      toast("Bulk migration failed: " + err.message, { error: true });
    }
  }

  paint();
}
