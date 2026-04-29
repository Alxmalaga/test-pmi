// Shared DOM helpers: element creation, diff modal, toast.

export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k === "html") node.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function")
      node.addEventListener(k.slice(2), v);
    else if (v !== null && v !== undefined) node.setAttribute(k, v);
  }
  for (const c of [].concat(children)) {
    if (c === null || c === undefined) continue;
    if (typeof c === "string") node.appendChild(document.createTextNode(c));
    else node.appendChild(c);
  }
  return node;
}

export function toast(msg, { error = false, ms = 2500 } = {}) {
  const t = document.getElementById("cms-toast");
  t.textContent = msg;
  t.classList.toggle("is-error", error);
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.hidden = true), ms);
}

// Show a prompt-style modal dialog. Returns the value or null if cancelled.
export function showPrompt(label, defaultValue = "") {
  return new Promise((resolve) => {
    const modal = document.getElementById("cms-modal");
    const titleEl = document.getElementById("cms-modal-title");
    const body = document.getElementById("cms-modal-body");
    const foot = document.getElementById("cms-modal-foot");
    titleEl.textContent = label;
    body.innerHTML = "";
    foot.innerHTML = "";

    const input = el("input", {
      type: "text",
      class: "cms-input",
      value: defaultValue,
      style: "width:100%;padding:8px;font-size:14px;border:1px solid #ccc;border-radius:4px;",
    });
    body.appendChild(input);
    setTimeout(() => input.focus(), 50);

    const cancelBtn = el("button", { class: "cms-btn cms-btn-ghost", onclick: () => close(null) }, "Cancel");
    const confirmBtn = el("button", { class: "cms-btn cms-btn-primary", onclick: () => close(input.value) }, "OK");
    foot.appendChild(cancelBtn);
    foot.appendChild(confirmBtn);

    document.getElementById("cms-modal-close").onclick = () => close(null);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") close(input.value);
      if (e.key === "Escape") close(null);
    });

    function close(v) {
      modal.hidden = true;
      resolve(v);
    }
    modal.hidden = false;
  });
}

export function colorizeDiff(text) {
  return text
    .split("\n")
    .map((line) => {
      const safe = line.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
      if (line.startsWith("@@")) return `<span class="hunk">${safe}</span>`;
      if (line.startsWith("+") && !line.startsWith("+++"))
        return `<span class="add">${safe}</span>`;
      if (line.startsWith("-") && !line.startsWith("---"))
        return `<span class="del">${safe}</span>`;
      return safe;
    })
    .join("\n");
}

// Open the diff modal. `changes` comes from the backend /api/diff response.
// Returns a promise that resolves to true (confirm) or false (cancel).
export function showDiff(title, changes, actions = {}) {
  return new Promise((resolve) => {
    const modal = document.getElementById("cms-modal");
    const titleEl = document.getElementById("cms-modal-title");
    const body = document.getElementById("cms-modal-body");
    const foot = document.getElementById("cms-modal-foot");
    titleEl.textContent = title;
    body.innerHTML = "";
    foot.innerHTML = "";

    if (!changes || changes.length === 0) {
      body.appendChild(el("p", {}, "No changes."));
    } else {
      for (const ch of changes) {
        const card = el("div", { class: "cms-change" }, [
          el("header", { class: "cms-change-head" }, [
            el("code", {}, ch.file),
            el("span", { class: "cms-change-action " + ch.action }, ch.action),
          ]),
          el("pre", {
            class: "cms-diff",
            html: colorizeDiff(ch.unifiedDiff),
          }),
        ]);
        body.appendChild(card);
      }
    }

    const cancelBtn = el(
      "button",
      { class: "cms-btn cms-btn-ghost", onclick: () => close(false) },
      "Cancel"
    );
    const confirmBtn = el(
      "button",
      {
        class: "cms-btn cms-btn-primary",
        onclick: () => close(true),
      },
      [el("i", { class: "fa fa-check" }), " ", actions.confirmLabel || "Confirm & Save"]
    );
    foot.appendChild(cancelBtn);
    foot.appendChild(confirmBtn);

    document.getElementById("cms-modal-close").onclick = () => close(false);

    function close(result) {
      modal.hidden = true;
      resolve(result);
    }
    modal.hidden = false;
  });
}
