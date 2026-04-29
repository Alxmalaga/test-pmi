import { api } from "../api.js";
import { el, showDiff, toast } from "../ui.js";

export async function render(main) {
  main.innerHTML = "";
  main.appendChild(el("h1", { class: "cms-h1" }, "Create new page"));

  // ---- Clone from existing page section ----
  const cloneCard = el("div", { class: "cms-card" });
  cloneCard.appendChild(el("h2", { class: "cms-h2" }, [el("i", { class: "fa fa-copy" }), " Clone from existing page"]));
  cloneCard.appendChild(el("p", { class: "cms-note" }, "Select a page to use as a template. Its content and blocks will be copied to the new page."));

  let cloneSource = null;
  let cloneData = null;
  let allPages = [];

  const cloneRow = el("div", { style: "display:flex;gap:.75rem;align-items:flex-start;flex-wrap:wrap;" });

  const cloneSelect = el("select", { style: "flex:1;min-width:200px;" }, [
    el("option", { value: "" }, "— select a page to clone —"),
  ]);
  cloneRow.appendChild(cloneSelect);

  const previewBtn = el("button", { class: "cms-btn", disabled: "disabled", onclick: showClonePreview }, [
    el("i", { class: "fa fa-eye" }), " Preview"
  ]);
  cloneRow.appendChild(previewBtn);

  const cloneInfo = el("div", { class: "cms-clone-info", style: "display:none;" });
  cloneRow.appendChild(cloneInfo);

  cloneCard.appendChild(cloneRow);
  cloneCard.appendChild(cloneInfo);
  main.appendChild(cloneCard);

  // ---- Clone preview modal ----
  function showClonePreview() {
    if (!cloneSource) return;
    const modal = document.getElementById("cms-modal");
    const title = document.getElementById("cms-modal-title");
    const body = document.getElementById("cms-modal-body");
    const foot = document.getElementById("cms-modal-foot");
    title.textContent = "Preview: " + cloneSource;
    body.innerHTML = "";

    // --- Live page preview ---
    let previewUrl = "/";
    if (cloneSource === "home") {
      previewUrl = "/index.html";
    } else {
      previewUrl = "/" + cloneSource + "/";
    }
    const previewFrame = el("iframe", {
      src: previewUrl,
      style: "width:100%;height:420px;border:1px solid #e5e7eb;border-radius:8px;margin-bottom:1.25rem;background:#fff;",
      loading: "lazy",
      allowfullscreen: true,
      referrerpolicy: "no-referrer",
      sandbox: "allow-same-origin allow-scripts allow-popups allow-forms"
    });
    body.appendChild(previewFrame);

    if (cloneData) {
      // Show page metadata
      const metaCard = el("div", { class: "cms-card" });
      metaCard.appendChild(el("strong", {}, "Page data"));
      const metaTable = el("table", { style: "width:100%;font-size:.85rem;margin-top:.5rem;" });
      for (const [k, v] of Object.entries(cloneData)) {
        if (k === "blocks") continue;
        const val = typeof v === "object" ? JSON.stringify(v).slice(0, 120) + (JSON.stringify(v).length > 120 ? "…" : "") : String(v);
        if (!val) continue;
        metaTable.innerHTML += `<tr><td style=\"padding:.25rem .5rem;font-weight:600;width:120px;vertical-align:top;\">${k}</td><td style=\"padding:.25rem .5rem;\">${val}</td></tr>`;
      }
      metaCard.appendChild(metaTable);
      body.appendChild(metaCard);

      // Show blocks preview
      if (cloneData.blocks && cloneData.blocks.length) {
        const blockCard = el("div", { class: "cms-card" });
        blockCard.appendChild(el("strong", {}, `Blocks (${cloneData.blocks.length})`));
        const blockList = el("div", { style: "margin-top:.5rem;display:flex;flex-wrap:wrap;gap:.35rem;" });
        for (const b of cloneData.blocks) {
          const chip = el("span", { class: "cms-theme-chip", style: "background:#e0f2fe;color:#0369a1;" }, b.type + (b.heading ? ": " + b.heading.slice(0, 40) : ""));
          blockList.appendChild(chip);
        }
        blockCard.appendChild(blockList);
        body.appendChild(blockCard);
      }
    }

    foot.innerHTML = "";
    foot.appendChild(el("button", { class: "cms-btn cms-btn-ghost", onclick: () => { modal.hidden = true; } }, "Close"));
    modal.hidden = false;
  }

  // ---- Load pages for clone selector ----
  (async () => {
    try {
      const { items } = await api.listPages();
      allPages = items;
      for (const p of items) {
        cloneSelect.appendChild(el("option", { value: p.slug }, p.title || p.slug));
      }
    } catch (err) {
      toast("Could not load pages: " + err.message, { error: true });
    }
  })();

  cloneSelect.onchange = async (e) => {
    const slug = e.target.value;
    cloneSource = slug || null;
    previewBtn.disabled = !slug;
    cloneInfo.style.display = "none";
    cloneBtn.style.display = slug ? "inline-flex" : "none";
    if (!slug) { cloneData = null; return; }
    try {
      cloneData = await api.getPage(slug);
      const blockCount = (cloneData.blocks || []).length;
      cloneInfo.style.display = "block";
      cloneInfo.innerHTML = "";
      cloneInfo.appendChild(el("span", { style: "color:#059669;font-size:.85rem;" }, [
        el("i", { class: "fa fa-check-circle" }),
        ` Loaded: ${cloneData.title || slug} (${Object.keys(cloneData).filter(k => k !== "blocks").length} fields, ${blockCount} block${blockCount === 1 ? "" : "s"})`
      ]));
      cloneBtn.innerHTML = `<i class="fa fa-copy"></i> Clone from "${cloneData.title || slug}"…`;
    } catch (err) {
      cloneInfo.style.display = "block";
      cloneInfo.innerHTML = `<span style="color:#dc2626;font-size:.85rem;"><i class="fa fa-exclamation-circle"></i> Could not load: ${err.message}</span>`;
    }
  };

  // ---- Separator ----
  main.appendChild(el("hr", { style: "margin:1.5rem 0;border:none;border-top:1px solid #e5e7eb;" }));

  // ---- New page form ----
  const form = el("div", { class: "cms-card" });
  form.appendChild(el("h2", { class: "cms-h2" }, [el("i", { class: "fa fa-file-text-o" }), " Or create from scratch"]));

  const state = {
    slug: "",
    archetype: "content",
    title: "",
    description: "",
    intro: "",
    heroBg: "/images/web/header/exploracion-mienra%20(1).jpeg",
  };

  function row(label, node) {
    return el("div", { class: "cms-form-row" }, [el("label", {}, label), node]);
  }

  form.appendChild(
    row(
      "Slug",
      el("input", {
        type: "text",
        placeholder: "my-new-page",
        oninput: (e) => (state.slug = e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-")),
      })
    )
  );
  form.appendChild(
    row(
      "Archetype",
      el("select", { onchange: (e) => (state.archetype = e.target.value) },
        ["content", "detail", "opportunity", "event", "membership-tier"].map((a) =>
          el("option", { value: a }, a)
        )
      )
    )
  );
  form.appendChild(
    row("Title", el("input", { type: "text", oninput: (e) => (state.title = e.target.value) }))
  );
  form.appendChild(
    row(
      "Description",
      el("textarea", { oninput: (e) => (state.description = e.target.value) })
    )
  );
  form.appendChild(
    row("Intro", el("textarea", { oninput: (e) => (state.intro = e.target.value) }))
  );
  form.appendChild(
    row("Hero image", el("input", { type: "text", value: state.heroBg, oninput: (e) => (state.heroBg = e.target.value) }))
  );

  const btnRow = el("div", { style: "margin-top:1rem;display:flex;gap:.75rem;align-items:center;flex-wrap:wrap;" });
  btnRow.appendChild(
    el("button", { class: "cms-btn cms-btn-primary", onclick: create }, [
      el("i", { class: "fa fa-plus" }), " Create from scratch…",
    ])
  );
  const cloneBtn = el("button", {
    class: "cms-btn",
    onclick: createFromClone,
    style: "border-color:#059669;color:#059669;display:none;",
  }, [
    el("i", { class: "fa fa-copy" }), " Clone from selected page…",
  ]);
  btnRow.appendChild(cloneBtn);
  form.appendChild(btnRow);
  main.appendChild(form);

  // ---- Create from scratch ----
  async function create() {
    if (!state.slug) return toast("Slug required", { error: true });
    try {
      const { token, changes } = await api.createPage(state.slug, state.archetype, {
        title: state.title,
        description: state.description,
        intro: state.intro,
        heroBg: state.heroBg,
      });
      const ok = await showDiff("Review new page", changes);
      if (!ok) return;
      await api.confirm(token);
      toast("Page created — opening editor");
      location.hash = "#/page/" + state.slug;
    } catch (err) {
      toast("Create failed: " + err.message, { error: true });
    }
  }

  // ---- Clone from existing page ----
  async function createFromClone() {
    if (!state.slug) return toast("Slug required", { error: true });
    if (!cloneSource || !cloneData) return toast("Select a page to clone", { error: true });
    try {
      // Create the page shell first
      const { token, changes } = await api.createPage(state.slug, state.archetype, {
        title: state.title || cloneData.title,
        description: state.description || cloneData.description,
        intro: state.intro || cloneData.intro,
        heroBg: state.heroBg || cloneData.heroBg,
      });
      const ok = await showDiff("Review new page (cloned from " + cloneSource + ")", changes);
      if (!ok) return;
      await api.confirm(token);

      // Now copy the cloned data (blocks, sections, etc.) into the new page
      const newPageData = { ...cloneData };
      // Override with user-specified fields
      if (state.title) newPageData.title = state.title;
      if (state.description) newPageData.description = state.description;
      if (state.intro) newPageData.intro = state.intro;
      if (state.heroBg) newPageData.heroBg = state.heroBg;

      const { token: token2, changes: changes2 } = await api.diffPage(state.slug, newPageData);
      const ok2 = await showDiff("Review cloned content for " + state.slug, changes2);
      if (!ok2) return;
      await api.savePage(state.slug, token2);
      toast("Page cloned from \"" + cloneSource + "\" — opening editor");
      location.hash = "#/page/" + state.slug;
    } catch (err) {
      toast("Clone failed: " + err.message, { error: true });
    }
  }
}
