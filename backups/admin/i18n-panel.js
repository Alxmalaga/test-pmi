// i18n-panel.js — Multi-language field editor (ES / EN / DE)
// Renders as a fourth tab in page-editor: Fields | Blocks | SEO | Languages
// Stores translations under state.i18n = { es: {...}, en: {...}, de: {...} }

import { el, toast } from "../ui.js";

const LANGS = [
  { code: "en", label: "English",  flag: "🇺🇸" },
  { code: "es", label: "Español",  flag: "🇵🇪" },
  { code: "de", label: "Deutsch",  flag: "🇩🇪" },
];

// Fields that are typically translated (text/textarea — not images/slugs/themes)
const TRANSLATABLE_KEYS = [
  "title", "heading", "subheading", "description", "intro", "body",
  "ctaLabel", "eyebrow", "caption",
];

/**
 * Render the i18n panel inside a container.
 * @param {HTMLElement} container
 * @param {Object}      state    — page JSON state (mutated in place)
 * @param {Function}    onChange — called after any mutation
 */
export function renderI18nPanel(container, state, onChange) {
  container.innerHTML = "";

  // Init i18n store
  if (!state.i18n) state.i18n = {};
  for (const { code } of LANGS) {
    if (!state.i18n[code]) state.i18n[code] = {};
  }

  // Detect translatable fields from state
  const translatableFields = Object.keys(state).filter(k =>
    TRANSLATABLE_KEYS.includes(k) || (typeof state[k] === "string" && state[k].length > 0 && !k.startsWith("_"))
  ).filter(k => typeof state[k] === "string");

  container.appendChild(el("h2", { class: "cms-h2", style: "margin-top:0;" }, [
    el("i", { class: "fa fa-language" }), " Multi-language"
  ]));
  container.appendChild(el("p", { class: "cms-note" }, "Translate key fields for ES / EN / DE markets. The base (default) value is your fallback. Translated values are stored under state.i18n."));

  // ── Active language selector ───────────────────────────────────────────────
  let activeLang = "en";
  const langTabs = el("div", { class: "i18n-lang-tabs" });
  const panels = {};

  LANGS.forEach(({ code, label, flag }) => {
    const tab = el("button", {
      class: "i18n-lang-tab" + (code === activeLang ? " is-active" : ""),
      onclick: () => switchLang(code),
    }, flag + " " + label);
    langTabs.appendChild(tab);
    panels[code] = el("div", { class: "i18n-lang-panel", style: code === activeLang ? "" : "display:none;" });
  });

  container.appendChild(langTabs);

  // ── Per-language panels ────────────────────────────────────────────────────
  LANGS.forEach(({ code, label, flag }) => {
    const panel = panels[code];

    // Copy from base button
    const copyBar = el("div", { style: "display:flex;gap:.5rem;align-items:center;margin-bottom:1rem;" }, [
      el("span", { style: "font-size:.8rem;color:#6b7280;" }, "Copy base values →"),
      el("button", { class: "cms-btn", onclick: () => copyFromBase(code) }, [
        el("i", { class: "fa fa-copy" }), " Fill from base"
      ]),
      el("span", { style: "font-size:.8rem;color:#6b7280;margin-left:.5rem;" },
        completionBadge(code, translatableFields, state)),
    ]);
    panel.appendChild(copyBar);

    if (!translatableFields.length) {
      panel.appendChild(el("p", { class: "cms-note" }, "No translatable text fields found on this page."));
    }

    // Render a field for each translatable key
    translatableFields.forEach(key => {
      const baseVal = state[key] || "";
      const transVal = state.i18n[code][key] || "";
      const isLong = baseVal.length > 80 || baseVal.includes("\n");

      const wrap = el("div", { class: "cms-field" });
      wrap.appendChild(el("label", {}, [
        document.createTextNode(humanize(key) + " "),
        el("span", { style: "font-size:.7rem;color:#94a3b8;font-weight:400;" },
          "(" + flag + " " + code.toUpperCase() + ")")
      ]));

      // Show base value as hint
      if (baseVal) {
        wrap.appendChild(el("div", { class: "i18n-base-hint" }, [
          el("span", { style: "font-weight:600;font-size:.72rem;color:#94a3b8;" }, "Base: "),
          el("span", { style: "font-size:.72rem;color:#94a3b8;" }, baseVal.slice(0, 100) + (baseVal.length > 100 ? "…" : "")),
        ]));
      }

      if (isLong) {
        const ta = el("textarea", {
          oninput: (e) => {
            state.i18n[code][key] = e.target.value;
            onChange();
          },
        }, transVal);
        wrap.appendChild(ta);
      } else {
        wrap.appendChild(el("input", {
          type: "text",
          value: transVal,
          placeholder: baseVal ? "Translate: " + baseVal.slice(0, 50) : "Enter " + code.toUpperCase() + " translation…",
          oninput: (e) => {
            state.i18n[code][key] = e.target.value;
            onChange();
          },
        }));
      }

      panel.appendChild(wrap);
    });

    // Blocks translation (if blocks exist)
    if (Array.isArray(state.blocks) && state.blocks.length) {
      panel.appendChild(el("h2", { class: "cms-h2" }, "Block translations"));
      panel.appendChild(el("p", { class: "cms-note" }, "Translate text fields within blocks."));

      state.blocks.forEach((block, bi) => {
        const blockWrap = el("div", { class: "cms-card", style: "margin-bottom:.75rem;" });
        blockWrap.appendChild(el("div", { style: "font-weight:600;font-size:.85rem;margin-bottom:.5rem;" },
          (block.type || "block") + (block.heading ? " — " + block.heading.slice(0, 40) : "")));

        const blockTrans = ["heading", "subheading", "body", "ctaLabel", "caption"];
        blockTrans.forEach(k => {
          if (!block[k] || typeof block[k] !== "string") return;
          const transKey = "block_" + bi + "_" + k;
          const transVal = state.i18n[code][transKey] || "";

          const fw = el("div", { class: "cms-field" });
          fw.appendChild(el("label", {}, humanize(k)));
          fw.appendChild(el("div", { class: "i18n-base-hint" }, block[k].slice(0, 80)));
          fw.appendChild(el("input", {
            type: "text",
            value: transVal,
            placeholder: "Translate…",
            oninput: (e) => { state.i18n[code][transKey] = e.target.value; onChange(); },
          }));
          blockWrap.appendChild(fw);
        });

        panel.appendChild(blockWrap);
      });
    }

    container.appendChild(panel);
  });

  // ── Export JSON ────────────────────────────────────────────────────────────
  const exportCard = el("div", { class: "cms-card", style: "margin-top:1rem;" });
  exportCard.appendChild(el("div", { class: "cms-h2", style: "font-size:1rem;margin:0 0 .75rem;" }, "Export translations"));
  exportCard.appendChild(el("p", { class: "cms-note" }, "Copy the i18n JSON block to use in your site renderer."));
  const exportBtn = el("button", { class: "cms-btn", onclick: () => {
    navigator.clipboard.writeText(JSON.stringify(state.i18n, null, 2));
    toast("i18n JSON copied to clipboard");
  }}, [el("i", { class: "fa fa-copy" }), " Copy i18n JSON"]);
  exportCard.appendChild(exportBtn);
  container.appendChild(exportCard);

  // ── Helpers ───────────────────────────────────────────────────────────────

  function switchLang(code) {
    activeLang = code;
    langTabs.querySelectorAll(".i18n-lang-tab").forEach((t, i) => {
      t.classList.toggle("is-active", LANGS[i].code === code);
    });
    Object.entries(panels).forEach(([c, p]) => {
      p.style.display = c === code ? "" : "none";
    });
  }

  function copyFromBase(code) {
    translatableFields.forEach(key => {
      if (state[key]) state.i18n[code][key] = state[key];
    });
    // Re-render by refreshing this panel
    renderI18nPanel(container, state, onChange);
    toast("Base values copied to " + code.toUpperCase());
  }
}

function completionBadge(code, fields, state) {
  const filled = fields.filter(k => state.i18n?.[code]?.[k]).length;
  return `${filled}/${fields.length} fields`;
}

function humanize(key) {
  return key.replace(/([A-Z])/g, " $1").replace(/[-_]/g, " ").replace(/^./, c => c.toUpperCase()).trim();
}
