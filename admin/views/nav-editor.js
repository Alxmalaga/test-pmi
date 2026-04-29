import { api } from "../api.js";
import { el, showDiff, toast } from "../ui.js";

export async function render(main) {
  main.innerHTML = "";
  main.appendChild(el("h1", { class: "cms-h1" }, "Navigation"));
  main.appendChild(
    el("p", { class: "cms-note" }, "Edit labels, hrefs, reorder or nest items. Changes update components/header.html after the diff review.")
  );

  let nav = await api.getNav();
  if (!nav.items) nav = { items: [] };

  const host = el("div", { class: "cms-nav-list" });
  main.appendChild(host);

  const bar = el("div", { style: "margin-top:1rem;display:flex;gap:.5rem;" }, [
    el(
      "button",
      {
        class: "cms-btn",
        onclick: () => {
          nav.items.push({ label: "New", href: "/new/" });
          paint();
        },
      },
      [el("i", { class: "fa fa-plus" }), " Add top-level item"]
    ),
    el(
      "button",
      { class: "cms-btn cms-btn-primary", onclick: save },
      [el("i", { class: "fa fa-save" }), " Save…"]
    ),
  ]);
  main.appendChild(bar);

  paint();

  function paint() {
    host.innerHTML = "";
    nav.items.forEach((item, i) => host.appendChild(renderItem(item, i)));
  }

  function renderItem(item, i) {
    const card = el("div", { class: "cms-nav-item" });
    const head = el("div", { class: "cms-nav-item-head" }, [
      el("input", {
        type: "text",
        value: item.label,
        style: "width:220px",
        oninput: (e) => (item.label = e.target.value),
      }),
      el("input", {
        type: "text",
        value: item.href || "",
        placeholder: "/href/",
        style: "flex:1",
        oninput: (e) => (item.href = e.target.value),
      }),
      moveButtons(nav.items, i, paint),
      el(
        "button",
        {
          class: "cms-btn cms-btn-ghost",
          title: "Delete",
          onclick: () => {
            if (!confirm("Delete this menu item?")) return;
            nav.items.splice(i, 1);
            paint();
          },
        },
        [el("i", { class: "fa fa-trash" })]
      ),
    ]);
    card.appendChild(head);
    const children = el("div", { class: "cms-nav-children" });
    (item.children || []).forEach((c, ci) => children.appendChild(renderChild(item, c, ci)));
    children.appendChild(
      el(
        "button",
        {
          class: "cms-btn",
          onclick: () => {
            item.children = item.children || [];
            item.children.push({ label: "New child", href: "/new/" });
            paint();
          },
        },
        [el("i", { class: "fa fa-plus" }), " Add child"]
      )
    );
    card.appendChild(children);
    return card;
  }

  function renderChild(parent, c, ci) {
    return el("div", { class: "cms-nav-child" }, [
      el("input", {
        type: "text",
        value: c.label,
        style: "width:180px",
        oninput: (e) => (c.label = e.target.value),
      }),
      el("input", {
        type: "text",
        value: c.href,
        style: "flex:1",
        oninput: (e) => (c.href = e.target.value),
      }),
      moveButtons(parent.children, ci, paint),
      el(
        "button",
        {
          class: "cms-btn cms-btn-ghost",
          onclick: () => {
            parent.children.splice(ci, 1);
            paint();
          },
        },
        [el("i", { class: "fa fa-trash" })]
      ),
    ]);
  }

  async function save() {
    try {
      const { token, changes } = await api.diffNav(nav);
      const ok = await showDiff("Review navigation changes", changes);
      if (!ok) return;
      await api.confirm(token);
      toast("Navigation saved — header.html updated");
    } catch (err) {
      toast("Save failed: " + err.message, { error: true });
    }
  }
}

function moveButtons(arr, i, paint) {
  return el("span", {}, [
    el(
      "button",
      {
        class: "cms-btn cms-btn-ghost",
        title: "Up",
        onclick: () => {
          if (i === 0) return;
          [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
          paint();
        },
      },
      "↑"
    ),
    el(
      "button",
      {
        class: "cms-btn cms-btn-ghost",
        title: "Down",
        onclick: () => {
          if (i === arr.length - 1) return;
          [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
          paint();
        },
      },
      "↓"
    ),
  ]);
}
