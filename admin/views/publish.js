import { api } from "../api.js";
import { el, toast } from "../ui.js";

export async function render(main) {
  main.innerHTML = "";
  main.appendChild(el("h1", { class: "cms-h1" }, "Publish"));

  const gs = await api.gitStatus();
  if (!gs.repo) {
    main.appendChild(
      el(
        "div",
        { class: "cms-card" },
        el(
          "p",
          {},
          "Not a git repository. Run `git init` in the project root to enable publishing."
        )
      )
    );
    return;
  }
  if (gs.dirty.length === 0) {
    main.appendChild(el("div", { class: "cms-card" }, "Working tree is clean. Nothing to publish."));
    return;
  }

  const selected = new Set(gs.dirty.map((d) => d.file));
  const list = el("div", { class: "cms-card" });
  list.appendChild(el("h2", { class: "cms-h2" }, "Dirty files"));
  for (const d of gs.dirty) {
    const row = el("div", { style: "display:flex;gap:.5rem;align-items:center;padding:.3rem 0;" }, [
      el("input", {
        type: "checkbox",
        checked: "checked",
        onchange: (e) => (e.target.checked ? selected.add(d.file) : selected.delete(d.file)),
      }),
      el("code", { style: "font-size:.8rem;color:#6b7280;" }, d.code),
      el("span", {}, d.file),
    ]);
    list.appendChild(row);
  }
  main.appendChild(list);

  const msgCard = el("div", { class: "cms-card" });
  msgCard.appendChild(el("h2", { class: "cms-h2" }, "Commit message"));
  const ta = el("textarea", { style: "width:100%;min-height:6rem" },
    "CMS: content update (" + gs.dirty.length + " file" + (gs.dirty.length === 1 ? "" : "s") + ")");
  msgCard.appendChild(ta);
  main.appendChild(msgCard);

  main.appendChild(
    el("div", {}, [
      el(
        "button",
        {
          class: "cms-btn",
          onclick: async () => {
            const files = Array.from(selected);
            const r = await api.publish(files, ta.value, { dry: true });
            alert("Dry run:\n" + JSON.stringify(r, null, 2));
          },
        },
        "Dry run"
      ),
      " ",
      el(
        "button",
        {
          class: "cms-btn cms-btn-primary",
          onclick: async () => {
            const files = Array.from(selected);
            if (files.length === 0) return toast("Select at least one file", { error: true });
            try {
              await api.publish(files, ta.value);
              toast("Committed");
              render(main);
            } catch (err) {
              toast("Commit failed: " + err.message, { error: true });
            }
          },
        },
        [el("i", { class: "fa fa-cloud-upload" }), " Commit"]
      ),
    ])
  );
}
