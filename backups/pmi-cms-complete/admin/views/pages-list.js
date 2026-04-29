import { api } from "../api.js";
import { el } from "../ui.js";

export async function render(main) {
  main.innerHTML = "";
  main.appendChild(el("h1", { class: "cms-h1" }, "Pages"));

  const search = el("input", {
    class: "cms-search",
    type: "text",
    placeholder: "Filter by slug, title or theme…",
    oninput: () => paint(),
  });
  main.appendChild(search);

  const grid = el("div", { class: "cms-grid cms-grid-2" });
  main.appendChild(grid);

  const { items } = await api.listPages();
  paint();

  function paint() {
    const q = search.value.trim().toLowerCase();
    grid.innerHTML = "";
    for (const p of items) {
      const hay = (p.slug + " " + p.title + " " + (p.theme || "")).toLowerCase();
      if (q && !hay.includes(q)) continue;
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
    if (grid.children.length === 0) {
      grid.appendChild(el("p", { class: "cms-note" }, "No pages match."));
    }
  }
}
