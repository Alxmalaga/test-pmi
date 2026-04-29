import { api } from "../api.js";
import { el } from "../ui.js";

export async function render(main) {
  main.innerHTML = "";
  main.appendChild(el("h1", { class: "cms-h1" }, "Dashboard"));

  const statusCard = el("div", { class: "cms-card" }, "Loading git status…");
  main.appendChild(statusCard);

  const pagesCard = el("div", { class: "cms-card" }, [
    el("h2", { class: "cms-h2" }, "Content pages"),
    el("div", { id: "cms-dash-pages" }, "Loading…"),
  ]);
  main.appendChild(pagesCard);

  const [{ items }, gs] = await Promise.all([api.listPages(), api.gitStatus()]);
  statusCard.innerHTML = "";
  statusCard.appendChild(el("h2", { class: "cms-h2" }, "Repository"));
  if (!gs.repo) {
    statusCard.appendChild(
      el(
        "p",
        { class: "cms-note" },
        "Not a git repository yet — run `git init` in the project root to enable Publish."
      )
    );
  } else {
    const count = gs.dirty.length;
    statusCard.appendChild(
      el(
        "p",
        { class: "cms-note" },
        count === 0
          ? "Working tree clean."
          : `${count} file${count === 1 ? "" : "s"} dirty. See Publish to commit.`
      )
    );
  }

  const pagesHost = document.getElementById("cms-dash-pages");
  pagesHost.innerHTML = "";
  const grid = el("div", { class: "cms-grid cms-grid-2" });
  for (const p of items) {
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
  }
  pagesHost.appendChild(grid);
}
