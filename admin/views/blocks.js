// views/blocks.js — Standalone #/blocks route.
// Shows the block builder as a full page (not tied to a specific page).
// Useful for building a reusable block library or previewing block types.

import { el, toast, showDiff } from "../ui.js";
import { renderBlockBuilder } from "./block-builder.js";
import { api } from "../api.js";
import { BLOCK_ORDER, BLOCK_TYPES } from "../block-library.js";

export async function render(main) {
  main.innerHTML = "";
  main.appendChild(el("h1", { class: "cms-h1" }, "Block Builder"));
  main.appendChild(el("p", { class: "cms-note" }, "Build page content with blocks. Choose a page to attach blocks to, or import an HTML file to auto-detect blocks."));

  // Page selector
  const selectorWrap = el("div", { class: "cms-field", style: "max-width:400px;margin-bottom:1.25rem;" }, [
    el("label", {}, "Attach to page"),
  ]);

  let currentSlug = null;
  let currentPageData = null;
  let builderApi = null;

  const pageSelect = el("select", {
    onchange: async e => {
      currentSlug = e.target.value;
      if (!currentSlug) return;
      try {
        currentPageData = await api.getPage(currentSlug);
        const existingBlocks = currentPageData.blocks || [];
        if (builderApi) builderApi.setBlocks(existingBlocks);
        toast("Loaded blocks for " + currentSlug);
      } catch (err) {
        toast("Could not load page: " + err.message, { error: true });
      }
    },
  }, [el("option", { value: "" }, "— select a page —")]);

  selectorWrap.appendChild(pageSelect);
  main.appendChild(selectorWrap);

  // Load pages
  try {
    const { items } = await api.listPages();
    for (const p of items) {
      pageSelect.appendChild(el("option", { value: p.slug }, p.title || p.slug));
    }
  } catch (err) {
    toast("Could not load pages: " + err.message, { error: true });
  }

  // Block builder
  const builderContainer = el("div");
  main.appendChild(builderContainer);

  builderApi = renderBlockBuilder(builderContainer, [], {
    onChange: (blocks) => {
      if (currentPageData) currentPageData.blocks = blocks;
    },
  });

  // Save bar
  const saveBar = el("div", { style: "margin-top:1.5rem;display:flex;gap:.75rem;align-items:center;" }, [
    el("button", {
      class: "cms-btn cms-btn-primary",
      onclick: async () => {
        if (!currentSlug) {
          toast("Select a page first", { error: true });
          return;
        }
        const blocks = builderApi.getBlocks();
        const next = { ...currentPageData, blocks };
        try {
          const { token, changes } = await api.diffPage(currentSlug, next);
          const ok = await showDiff("Review block changes — " + currentSlug, changes);
          if (!ok) return;
          await api.savePage(currentSlug, token);
          toast("Blocks saved to " + currentSlug);
        } catch (err) {
          toast("Save failed: " + err.message, { error: true });
        }
      },
    }, [el("i", { class: "fa fa-save" }), " Save blocks to page…"]),

    el("a", {
      class: "cms-btn",
      href: "#/pages",
    }, [el("i", { class: "fa fa-arrow-left" }), " Back to pages"]),
  ]);
  main.appendChild(saveBar);
}
