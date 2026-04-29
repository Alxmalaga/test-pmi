// views/merge-wizard.js — 3-step Section Merge Wizard (patched v2)
// Fixes applied:
//   1. Global message listener cleanup on every step change
//   2. postMessage origin + payload validation (security)
//   3. Guard on state.selection.outerHTML before sanitize call
//   4. Guard on state.sanitized before renderReviewStep
//   5. idx input: Number() instead of parseInt+trim
//   6. state.step reset after merge
//   7. iframe src cleanup on step leave (memory)
//   8. search closure guaranteed via direct ref (already correct, made explicit)

import { api } from "../api.js";
import { el, toast, showDiff } from "../ui.js";

// ── Trusted origin for postMessage from sandboxed iframes ─────────────────────
// Must match the origin where sandbox pages are served.
// Falls back to current origin if api.sandboxOrigin() is not defined.
function getSandboxOrigin() {
  if (typeof api.sandboxOrigin === "function") return api.sandboxOrigin();
  return window.location.origin; // safe default: same origin
}

export async function render(main) {
  main.innerHTML = "";
  main.appendChild(el("h1", { class: "cms-h1" }, [
    el("i", { class: "fa fa-magic" }), " Section Merge Wizard"
  ]));
  main.appendChild(el("p", { class: "cms-note" },
    "Pick a source page/template, click the section you want, then merge it into a destination page. " +
    "Foreign CSS, classes, scripts, and assets are sanitized to PMI conventions automatically."
  ));

  // ── Step bar ────────────────────────────────────────────────────────────────
  const stepBar = el("div", { class: "merge-steps", style: "display:flex;gap:1rem;margin:1rem 0;" });
  const steps = ["Source", "Pick section", "Review & merge"].map((label, i) =>
    el("div", {
      class: "merge-step",
      "data-step": String(i),
      style: "padding:.5rem 1rem;border-radius:6px;background:#f3f4f6;font-size:.85rem;",
    }, `${i + 1}. ${label}`)
  );
  steps.forEach((s) => stepBar.appendChild(s));
  main.appendChild(stepBar);

  const stage = el("div", { class: "merge-stage" });
  main.appendChild(stage);

  // ── Shared state ─────────────────────────────────────────────────────────────
  const state = {
    step:       0,
    source:     null,   // { kind: "page"|"template", id, label }
    selection:  null,   // validated postMessage payload from sandbox-bridge
    sanitized:  null,   // result of /api/sanitize
    pages:      [],
    templates:  [],
  };

  // FIX 1: single global message listener ref — cleaned up on every step change
  let _msgHandler = null;

  function removeMsgHandler() {
    if (_msgHandler) {
      window.removeEventListener("message", _msgHandler);
      _msgHandler = null;
    }
  }

  // FIX 7: track current iframe so we can null src on leave
  let _currentIframe = null;

  function cleanupStep() {
    removeMsgHandler();
    // Revoke any blob URLs held by the iframe to release memory
    if (_currentIframe) {
      _currentIframe.src = "about:blank";
      _currentIframe = null;
    }
  }

  // Pre-load sources
  try {
    const [pagesRes, tplRes] = await Promise.all([
      api.listPages(),
      api.listTemplates().catch(() => ({ items: [] })), // graceful if templates not implemented
    ]);
    state.pages     = pagesRes.items || [];
    state.templates = tplRes.items   || [];
  } catch (err) {
    toast("Failed to load sources: " + err.message, { error: true });
  }

  // ── Auto-select source from ?template= or ?page= hash param ──────────────────
  const params = new URLSearchParams(location.hash.split("?")[1] || "");
  const tplId = params.get("template");
  const pageSlug = params.get("page");
  if (tplId) {
    const match = state.templates.find((t) => t.id === tplId);
    if (match) {
      state.source = { kind: "template", id: match.id, label: match.name };
    }
  } else if (pageSlug) {
    const match = state.pages.find((p) => p.slug === pageSlug);
    if (match) {
      state.source = { kind: "page", id: match.slug, label: match.title || match.slug };
    }
  }

  // ── setStep ──────────────────────────────────────────────────────────────────
  function setStep(n) {
    cleanupStep(); // always clean before switching
    state.step = n;
    steps.forEach((s, i) => {
      s.style.background = i === n ? "#3a50d9" : i < n ? "#16a34a" : "#f3f4f6";
      s.style.color      = i <= n ? "#fff" : "#111";
    });
    stage.innerHTML = "";
    if (n === 0) renderSourceStep();
    else if (n === 1) renderPickStep();
    else if (n === 2) renderReviewStep();
  }

  // ── Step 1: source picker ────────────────────────────────────────────────────
  function renderSourceStep() {
    // FIX 8: search is in the same closure as refresh() so the ref is always valid
    const search = el("input", {
      type:        "text",
      class:       "cms-search",
      placeholder: "Filter by slug, title, or template name…",
      style:       "margin-bottom:1rem;font-size:1rem;padding:.6rem;",
      oninput:     () => refresh(),
    });
    stage.appendChild(search);

    const grid = el("div", {
      class: "merge-source-grid",
      style: "display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:.75rem;",
    });
    stage.appendChild(grid);

    function refresh() {
      const q = search.value.trim().toLowerCase();
      grid.innerHTML = "";

      const items = [
        ...state.pages.map((p) => ({
          kind: "page",
          id:   p.slug,
          label: p.title || p.slug,
          sub:  p.slug,
        })),
        ...state.templates.map((t) => ({
          kind:  "template",
          id:    t.id,
          label: t.name,
          sub:   `${t.kind} · ${t.blockCount} blocks`,
        })),
      ].filter((it) =>
        !q ||
        it.label.toLowerCase().includes(q) ||
        it.id.toLowerCase().includes(q)
      );

      if (!items.length) {
        grid.appendChild(el("p", { class: "cms-note" }, "No sources match."));
        return;
      }

      for (const it of items) {
        const card = el("button", {
          class: "cms-card merge-source-card",
          style: "padding:.75rem;text-align:left;cursor:pointer;border:1px solid #e5e7eb;background:#fff;width:100%;",
          onclick: () => {
            state.source = it;
            setStep(1);
          },
        }, [
          el("div", { style: "display:flex;align-items:center;gap:.4rem;margin-bottom:.25rem;" }, [
            el("i", {
              class: "fa " + (it.kind === "page" ? "fa-file-text-o" : "fa-clone"),
              style: "color:" + (it.kind === "page" ? "#3b82f6" : "#a855f7"),
            }),
            el("strong", {}, it.label),
          ]),
          el("div", { style: "font-size:.75rem;color:#6b7280;font-family:monospace;" }, it.sub),
        ]);
        grid.appendChild(card);
      }
    }

    refresh();
  }

  // ── Step 2: sandbox iframe + click-pick ──────────────────────────────────────
  function renderPickStep() {
    if (!state.source) {
      toast("No source selected", { error: true });
      setStep(0);
      return;
    }

    stage.appendChild(el("div", { style: "display:flex;gap:1rem;align-items:center;margin-bottom:.75rem;" }, [
      el("button", { class: "cms-btn cms-btn-ghost", onclick: () => setStep(0) }, [
        el("i", { class: "fa fa-arrow-left" }), " Change source"
      ]),
      el("p", { class: "cms-note", style: "margin:0;" }, [
        "Source: ",
        el("strong", {}, state.source.label),
        " — hover a section, click to capture.",
      ]),
    ]));

    const iframeWrap = el("div", {
      style: "border:1px solid #e5e7eb;border-radius:6px;overflow:hidden;background:#fff;height:calc(100vh - 14rem);",
    });

    const iframe = el("iframe", {
      src:   api.sandboxUrl(state.source.kind, state.source.id),
      style: "width:100%;height:100%;border:0;",
    });
    _currentIframe = iframe; // FIX 7: track for cleanup
    iframeWrap.appendChild(iframe);
    stage.appendChild(iframeWrap);

    // FIX 1 + 2: clean then register single handler with origin validation
    removeMsgHandler();

    const expectedOrigin = getSandboxOrigin();

    _msgHandler = function (ev) {
      // FIX 2: validate origin — accept null origin (sandbox iframe without allow-same-origin)
      if (ev.origin !== expectedOrigin && ev.origin !== "null") {
        console.warn("[merge-wizard] Ignored message from unexpected origin:", ev.origin);
        return;
      }

      const msg = ev.data;
      if (!msg || typeof msg !== "object") return;
      if (msg.type !== "pick") return;

      // FIX 3: validate selection payload structure
      if (
        !msg.selection ||
        typeof msg.selection.outerHTML !== "string" ||
        msg.selection.outerHTML.trim() === ""
      ) {
        toast("Invalid selection payload from iframe — try clicking a different section.", { error: true });
        return;
      }

      removeMsgHandler(); // FIX 1: clean up immediately after first valid pick
      state.selection = msg.selection;
      runSanitize();
    };

    window.addEventListener("message", _msgHandler);
  }

  // ── Sanitize bridge ───────────────────────────────────────────────────────────
  async function runSanitize() {
    // FIX 4: guard before accessing selection properties
    if (!state.selection || typeof state.selection.outerHTML !== "string") {
      toast("Invalid selection — please go back and click a section.", { error: true });
      setStep(1);
      return;
    }

    stage.innerHTML = "";
    stage.appendChild(el("p", { class: "cms-note" }, [
      el("i", { class: "fa fa-spinner fa-spin" }), " Sanitizing selection…"
    ]));

    try {
      const result = await api.sanitize({
        html:       state.selection.outerHTML,
        css:        state.selection.css || "",
        sourceUrl:  api.sandboxUrl(state.source.kind, state.source.id),
        materialize: true,
      });

      // FIX 6: validate sanitize result before proceeding
      if (!result) {
        throw new Error("Sanitize returned empty result");
      }

      state.sanitized = result;
      setStep(2);
    } catch (err) {
      toast("Sanitize failed: " + err.message, { error: true });
      setStep(1);
    }
  }

  // ── Step 3: review + destination + merge ──────────────────────────────────────
  function renderReviewStep() {
    // FIX 6: guard on sanitized data
    if (!state.sanitized) {
      toast("No sanitized data available — please re-pick a section.", { error: true });
      setStep(1);
      return;
    }

    const split = el("div", { style: "display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1rem;" });
    stage.appendChild(split);

    // ── Left: sanitization report ──────────────────────────────────────────
    const left = el("div", { class: "cms-card", style: "padding:.75rem;" });
    left.appendChild(el("h3", { style: "margin:0 0 .5rem;" }, "Sanitization report"));

    const r = (state.sanitized.report) || { entries: [] };

    const summary = state.sanitized.matched
      ? el("p", {}, [
          el("i", { class: "fa fa-check-circle", style: "color:#16a34a" }),
          " Matched block type: ",
          el("code", {}, state.sanitized.block?.type || "?"),
        ])
      : el("p", {}, [
          el("i", { class: "fa fa-exclamation-triangle", style: "color:#d97706" }),
          " No block match — using customHTML fallback.",
        ]);
    left.appendChild(summary);

    const list = el("div", {
      style: "display:flex;flex-direction:column;gap:.25rem;font-size:.8rem;max-height:50vh;overflow:auto;",
    });
    const entries = Array.isArray(r.entries) ? r.entries : [];
    if (entries.length === 0) {
      list.appendChild(el("p", { class: "cms-note" }, "No issues reported."));
    }
    for (const e of entries) {
      const icon  = e.level === "error" ? "fa-times-circle"        : e.level === "warn" ? "fa-exclamation-triangle" : "fa-check";
      const color = e.level === "error" ? "#dc2626"                : e.level === "warn" ? "#d97706"                 : "#16a34a";
      list.appendChild(el("div", { style: "display:flex;gap:.5rem;align-items:flex-start;" }, [
        el("i", { class: "fa " + icon, style: `color:${color};margin-top:2px;flex:0 0 auto;` }),
        el("span", {}, `${e.kind || ""}: ${e.message || ""}`),
      ]));
    }
    left.appendChild(list);
    split.appendChild(left);

    // ── Right: destination + actions ───────────────────────────────────────
    const right = el("div", { class: "cms-card", style: "padding:.75rem;" });
    right.appendChild(el("h3", { style: "margin:0 0 .5rem;" }, "Destination"));

    const destSel = el("select", { class: "cms-input" }, [
      el("option", { value: "" }, "— pick a destination page —"),
      ...state.pages.map((p) => el("option", { value: p.slug }, p.title || p.slug)),
    ]);
    right.appendChild(destSel);

    right.appendChild(el("label", { style: "display:block;margin-top:.75rem;font-size:.85rem;" },
      "Insert at block index (blank = append):"
    ));

    // FIX 5: use Number() directly — no parseInt + trim needed on type=number
    const idxInput = el("input", {
      type:        "number",
      class:       "cms-input",
      min:         "0",
      step:        "1",
      placeholder: "append",
    });
    right.appendChild(idxInput);

    // Save as template option
    const saveTplWrap = el("div", { style: "margin-top:.75rem;padding-top:.75rem;border-top:1px solid #e5e7eb;" });
    const saveTplBox  = el("input", { type: "checkbox", id: "merge-save-tpl" });
    saveTplWrap.appendChild(el("label", { style: "display:flex;gap:.4rem;align-items:center;" }, [
      saveTplBox, " Also save as template"
    ]));
    const tplName = el("input", {
      type:        "text",
      class:       "cms-input",
      placeholder: "Template name",
      style:       "margin-top:.5rem;display:none;",
    });
    saveTplBox.addEventListener("change", () => {
      tplName.style.display = saveTplBox.checked ? "block" : "none";
    });
    saveTplWrap.appendChild(tplName);
    right.appendChild(saveTplWrap);

    // Actions
    const actions = el("div", { style: "display:flex;gap:.5rem;margin-top:1rem;" });
    actions.appendChild(
      el("button", { class: "cms-btn cms-btn-ghost", onclick: () => setStep(1) }, [
        el("i", { class: "fa fa-arrow-left" }), " Pick again"
      ])
    );

    actions.appendChild(
      el("button", {
        class:   "cms-btn cms-btn-primary",
        onclick: async () => {
          const destSlug = destSel.value;
          if (!destSlug) {
            toast("Pick a destination page", { error: true });
            return;
          }

          // FIX 5: clean number parsing — no parseInt, no trim
          const idxVal = idxInput.value;
          const idx    = idxVal === "" ? null : Number(idxVal);

          // Validate idx is a safe integer if provided
          if (idx !== null && (!Number.isInteger(idx) || idx < 0)) {
            toast("Block index must be a non-negative integer", { error: true });
            return;
          }

          const payload = {
            destSlug,
            block: state.sanitized.block,
            index: idx,
          };

          if (saveTplBox.checked && tplName.value.trim()) {
            payload.saveAsTemplate = {
              name: tplName.value.trim(),
              kind: "section",
              tags: [],
            };
          }

          try {
            const { token, changes, insertedAt, templateWritten } = await api.merge(payload);
            const ok = await showDiff(
              `Merge into ${destSlug} at index ${insertedAt ?? "end"}`,
              changes,
              { confirmLabel: "Apply merge" }
            );
            if (!ok) return;

            await api.confirm(token);

            toast(
              `Merged into ${destSlug} at index ${insertedAt}` +
              (templateWritten ? ` · template "${templateWritten.name}" saved` : "")
            );

            // FIX 6 + 7: full state reset
            state.source    = null;
            state.selection = null;
            state.sanitized = null;
            // state.step is set by setStep(0) — explicit for clarity
            setStep(0);

          } catch (err) {
            toast("Merge failed: " + err.message, { error: true });
          }
        },
      }, [el("i", { class: "fa fa-check" }), " Apply merge"])
    );

    right.appendChild(actions);
    split.appendChild(right);
  }

  // Kick off — skip source picker if pre-selected
  setStep(state.source ? 1 : 0);
}
