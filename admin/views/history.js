// views/history.js — Revision History view (#/history/:slug)
// Lists timestamped backups for a page, shows unified diff between versions,
// and allows restoring any backup through the standard diff-confirm flow.

import { api } from "../api.js";
import { el, toast, showDiff, colorizeDiff } from "../ui.js";

export async function render(main, slug) {
  main.innerHTML = "";

  const bar = el("div", { class: "cms-editor-bar" }, [
    el("a", { class: "cms-btn cms-btn-ghost", href: slug ? "#/page/" + slug : "#/pages" }, [
      el("i", { class: "fa fa-arrow-left" }), " " + (slug ? "Back to editor" : "Pages")
    ]),
    el("strong", {}, slug ? "Revision History — " + slug : "Revision History"),
    el("span", { class: "cms-spacer" }),
  ]);
  main.appendChild(bar);

  if (!slug) {
    // Show page selector
    main.appendChild(el("p", { class: "cms-note" }, "Select a page to view its revision history."));
    const { items } = await api.listPages();
    const grid = el("div", { class: "cms-grid cms-grid-2" });
    for (const p of items) {
      grid.appendChild(el("a", { class: "cms-page-tile", href: "#/history/" + p.slug }, [
        el("div", { class: "cms-page-tile-title" }, p.title || p.slug),
        el("div", { class: "cms-page-tile-slug" }, p.slug),
      ]));
    }
    main.appendChild(grid);
    return;
  }

  // ── Load backups ──────────────────────────────────────────────────────────
  const loadingEl = el("p", { class: "cms-note" }, "Loading backups…");
  main.appendChild(loadingEl);

  let backups = [];
  try {
    const result = await api.listBackups(slug);
    backups = result.backups || [];
  } catch (err) {
    if (err.status === 404) {
      loadingEl.textContent = "No backups found for this page yet. Backups are created automatically every time you save.";
    } else {
      loadingEl.textContent = "Could not load backups: " + err.message;
    }
    return;
  }

  loadingEl.remove();

  if (!backups.length) {
    main.appendChild(el("div", { class: "cms-card" }, [
      el("p", {}, "No backups found for this page yet. Backups are created automatically every time you save.")
    ]));
    return;
  }

  // ── Layout: list + diff viewer ────────────────────────────────────────────
  const layout = el("div", { style: "display:grid;grid-template-columns:280px 1fr;gap:1.25rem;height:calc(100vh - 7rem);" });

  // Backup list
  const listCol = el("div", { style: "overflow-y:auto;" });
  listCol.appendChild(el("h2", { class: "cms-h2", style: "margin-top:0;" }, [
    el("i", { class: "fa fa-history" }), " " + backups.length + " backup" + (backups.length !== 1 ? "s" : "")
  ]));

  const diffCol = el("div", { style: "overflow-y:auto;" });
  diffCol.appendChild(el("div", { class: "cms-card" }, [
    el("p", { class: "cms-note" }, "Select a backup from the list to view its diff and restore options.")
  ]));

  layout.appendChild(listCol);
  layout.appendChild(diffCol);
  main.appendChild(layout);

  // Render backup list
  backups.forEach((backup, idx) => {
    const date = new Date(backup.timestamp);
    const dateStr = date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
    const timeStr = date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const isLatest = idx === 0;

    const item = el("div", {
      class: "hist-item",
      onclick: () => selectBackup(backup, item),
    }, [
      el("div", { class: "hist-item-date" }, dateStr + " " + timeStr),
      el("div", { class: "hist-item-meta" }, [
        isLatest ? el("span", { class: "hist-badge hist-badge-latest" }, "Latest") : null,
        el("span", { class: "hist-badge" }, "v" + (backups.length - idx)),
      ]),
      el("div", { class: "hist-item-file", style: "font-size:.72rem;color:#94a3b8;margin-top:.2rem;" }, backup.file || backup.id || ""),
    ]);

    listCol.appendChild(item);
  });

  let activeItem = null;

  async function selectBackup(backup, itemEl) {
    // Highlight active
    activeItem?.classList.remove("is-active");
    itemEl.classList.add("is-active");
    activeItem = itemEl;

    diffCol.innerHTML = "";
    diffCol.appendChild(el("p", { class: "cms-note" }, "Loading diff…"));

    try {
      const result = await api.getBackupDiff(slug, backup.id || backup.file);
      diffCol.innerHTML = "";

      // Header
      const hdr = el("div", { class: "cms-card", style: "margin-bottom:1rem;" });
      hdr.appendChild(el("div", { style: "display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem;" }, [
        el("div", {}, [
          el("div", { style: "font-weight:600;" }, new Date(backup.timestamp).toLocaleString("en-GB")),
          el("div", { class: "cms-note", style: "margin:0;" }, backup.file || backup.id || ""),
        ]),
        el("div", { style: "display:flex;gap:.5rem;" }, [
          el("button", {
            class: "cms-btn",
            onclick: () => previewBackup(result.content, slug),
          }, [el("i", { class: "fa fa-eye" }), " Preview"]),
          el("button", {
            class: "cms-btn cms-btn-primary",
            onclick: () => restoreBackup(slug, backup, result.content),
          }, [el("i", { class: "fa fa-rotate-left" }), " Restore this version"]),
        ]),
      ]));
      diffCol.appendChild(hdr);

      // Diff viewer
      if (result.unifiedDiff) {
        const diffCard = el("div", { class: "cms-card" });
        diffCard.appendChild(el("div", { style: "font-size:.85rem;font-weight:600;margin-bottom:.5rem;" }, "Changes vs current version:"));
        diffCard.appendChild(el("pre", {
          class: "cms-diff",
          html: colorizeDiff(result.unifiedDiff),
        }));
        diffCol.appendChild(diffCard);
      } else {
        diffCol.appendChild(el("div", { class: "cms-card" }, [
          el("p", { class: "cms-note" }, "No diff available — showing raw content."),
        ]));
      }

      // Raw content viewer
      if (result.content) {
        const rawCard = el("div", { class: "cms-card" });
        rawCard.appendChild(el("div", {
          style: "display:flex;justify-content:space-between;align-items:center;margin-bottom:.5rem;"
        }, [
          el("span", { style: "font-size:.85rem;font-weight:600;" }, "Snapshot content"),
          el("button", { class: "cms-btn cms-btn-ghost", onclick: () => {
            navigator.clipboard.writeText(JSON.stringify(result.content, null, 2));
            toast("Copied to clipboard");
          }}, [el("i", { class: "fa fa-copy" }), " Copy JSON"]),
        ]));
        const pre = el("pre", {
          style: "max-height:300px;overflow-y:auto;font-size:.75rem;background:#0f172a;color:#e2e8f0;padding:.75rem;border-radius:6px;white-space:pre-wrap;",
        }, JSON.stringify(result.content, null, 2));
        rawCard.appendChild(pre);
        diffCol.appendChild(rawCard);
      }

    } catch (err) {
      diffCol.innerHTML = "";
      diffCol.appendChild(el("div", { class: "cms-card" }, [
        el("p", { style: "color:#dc2626;" }, "Error loading backup: " + err.message),
      ]));
    }
  }

  async function restoreBackup(slug, backup, content) {
    try {
      const { token, changes } = await api.diffPage(slug, content);
      const ok = await showDiff("Restore backup from " + new Date(backup.timestamp).toLocaleString("en-GB"), changes, {
        confirmLabel: "Restore this version",
      });
      if (!ok) return;
      await api.savePage(slug, token);
      toast("Restored — redirecting to editor…");
      setTimeout(() => { location.hash = "#/page/" + slug; }, 1000);
    } catch (err) {
      toast("Restore failed: " + err.message, { error: true });
    }
  }

  function previewBackup(content, slug) {
    api.preview(slug, content).then(({ url }) => {
      window.open("http://127.0.0.1:8080" + url, "_blank");
    }).catch(err => toast("Preview failed: " + err.message, { error: true }));
  }
}
