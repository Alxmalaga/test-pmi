// block-builder.js — Full Block Builder UI.
// Renders inside any <main> element. Used by page-editor.js (tab), new-page.js, and #/blocks route.
//
// Usage:
//   import { renderBlockBuilder } from "./views/block-builder.js";
//   const { getBlocks, setBlocks } = renderBlockBuilder(container, initialBlocks, { onChange });

import { BLOCK_TYPES, BLOCK_ORDER, createBlock } from "../block-library.js";
import { parseHTMLFile } from "../html-parser.js";
import { el, toast } from "../ui.js";
import { api } from "../api.js";

/**
 * @param {HTMLElement} container    — where to render
 * @param {Array}       initialBlocks — existing blocks array from JSON
 * @param {Object}      opts
 * @param {Function}    opts.onChange  — called with updated blocks array on every change
 * @returns {{ getBlocks, setBlocks }}
 */
export function renderBlockBuilder(container, initialBlocks = [], { onChange } = {}) {
  let blocks = initialBlocks.map(b => ({ ...b, _id: b._id || crypto.randomUUID() }));
  let editingId = null;  // which block is open in the edit panel

  container.innerHTML = "";
  container.appendChild(buildUI());

  // -------------------------------------------------------------------------
  // Top-level layout
  // -------------------------------------------------------------------------

  function buildUI() {
    const wrap = el("div", { class: "bb-wrap" });

    // 1. Import zone (Option A)
    wrap.appendChild(buildImportZone());

    // 2. Block library palette (Option B)
    wrap.appendChild(buildPalette());

    // 3. Canvas + edit panel
    const body = el("div", { class: "bb-body" });
    body.appendChild(buildCanvas());
    body.appendChild(buildEditPanel());
    wrap.appendChild(body);

    return wrap;
  }

  // -------------------------------------------------------------------------
  // A — Import HTML zone
  // -------------------------------------------------------------------------

  function buildImportZone() {
    const zone = el("div", { class: "bb-import-zone cms-drop" }, [
      el("i", { class: "fa fa-file-code-o", style: "font-size:1.5rem;margin-bottom:.5rem;display:block;" }),
      el("strong", {}, "Drop an HTML file here"),
      el("span", { style: "display:block;font-size:.8rem;margin-top:.25rem;" }, "or click to choose — blocks will be extracted automatically"),
    ]);

    const fileInput = el("input", { type: "file", accept: ".html,text/html", style: "display:none" });
    zone.appendChild(fileInput);

    zone.onclick = () => fileInput.click();
    zone.ondragover  = e => { e.preventDefault(); zone.classList.add("is-over"); };
    zone.ondragleave = () => zone.classList.remove("is-over");
    zone.ondrop = async e => {
      e.preventDefault();
      zone.classList.remove("is-over");
      const file = e.dataTransfer.files[0];
      if (file) await importFile(file);
    };
    fileInput.onchange = async () => {
      if (fileInput.files[0]) await importFile(fileInput.files[0]);
    };

    return zone;
  }

  async function importFile(file) {
    try {
      toast("Parsing " + file.name + "…");
      const { blocks: parsed, meta } = await parseHTMLFile(file);
      if (!parsed.length) {
        toast("No blocks detected — check the HTML structure", { error: true });
        return;
      }
      // Show block selection modal instead of immediately replacing
      const selected = await showBlockSelectionModal(parsed, file.name);
      if (!selected || !selected.length) return; // user cancelled

      if (blocks.length > 0) {
        const ok = confirm(`Replace existing ${blocks.length} block(s) with ${selected.length} imported block(s)?`);
        if (!ok) return;
      }
      blocks = selected;
      editingId = null;
      repaintCanvas();
      repaintEditPanel();
      notify();
      toast(`Imported ${selected.length} block${selected.length === 1 ? "" : "s"} from ${file.name}`);
    } catch (err) {
      toast("Import failed: " + err.message, { error: true });
      console.error(err);
    }
  }

  /**
   * Show a modal with selectable block cards for the user to choose which blocks to import.
   * Returns the array of selected blocks, or null if cancelled.
   */
  function showBlockSelectionModal(parsedBlocks, fileName) {
    return new Promise((resolve) => {
      const modal = document.getElementById("cms-modal");
      const title = document.getElementById("cms-modal-title");
      const body = document.getElementById("cms-modal-body");
      const foot = document.getElementById("cms-modal-foot");

      title.textContent = "Select blocks to import from " + fileName;

      // Track selection state
      const selected = new Set(parsedBlocks.map((_, i) => i)); // all selected by default

      const grid = el("div", { style: "display:flex;flex-direction:column;gap:.5rem;max-height:60vh;overflow-y:auto;" });

      parsedBlocks.forEach((block, idx) => {
        const def = BLOCK_TYPES[block.type] || { label: block.type, icon: "fa-cube" };
        const isSelected = selected.has(idx);

        const card = el("div", {
          class: "bb-import-card" + (isSelected ? " is-selected" : ""),
          style: "display:flex;align-items:center;gap:.75rem;padding:.5rem .75rem;border:2px solid " + (isSelected ? "#3a50d9" : "#e5e7eb") + ";border-radius:6px;cursor:pointer;transition:all .15s;background:" + (isSelected ? "#eef2ff" : "#fff") + ";",
          onclick: () => {
            if (selected.has(idx)) {
              selected.delete(idx);
            } else {
              selected.add(idx);
            }
            card.style.borderColor = selected.has(idx) ? "#3a50d9" : "#e5e7eb";
            card.style.background = selected.has(idx) ? "#eef2ff" : "#fff";
            checkbox.checked = selected.has(idx);
            updateCount();
          }
        });

        const checkbox = el("input", { type: "checkbox", checked: isSelected, style: "width:18px;height:18px;accent-color:#3a50d9;cursor:pointer;", onchange: (e) => {
          e.stopPropagation();
          card.click();
        }});

        const icon = el("i", { class: "fa " + def.icon, style: "font-size:1.2rem;color:#3a50d9;width:24px;text-align:center;" });

        const info = el("div", { style: "flex:1;" });
        info.appendChild(el("div", { style: "font-weight:600;font-size:.85rem;" }, def.label));
        const previewText = block.heading || block.title || block.subheading || "";
        if (previewText) {
          info.appendChild(el("div", { style: "font-size:.8rem;color:#6b7280;margin-top:2px;" }, previewText.slice(0, 80)));
        }

        card.appendChild(checkbox);
        card.appendChild(icon);
        card.appendChild(info);
        grid.appendChild(card);
      });

      body.innerHTML = "";
      body.appendChild(grid);

      const countLabel = el("div", { style: "font-size:.85rem;color:#6b7280;margin-top:.5rem;text-align:center;" });
      function updateCount() {
        countLabel.textContent = selected.size + " of " + parsedBlocks.length + " blocks selected";
      }
      updateCount();
      body.appendChild(countLabel);

      // Select/deselect all buttons
      const actionRow = el("div", { style: "display:flex;gap:.5rem;justify-content:center;margin-top:.5rem;" });
      actionRow.appendChild(el("button", { class: "cms-btn cms-btn-ghost", onclick: () => {
        // Select all
        selected.clear();
        parsedBlocks.forEach((_, i) => selected.add(i));
        grid.querySelectorAll(".bb-import-card").forEach((c, i) => {
          c.style.borderColor = "#3a50d9";
          c.style.background = "#eef2ff";
          c.querySelector("input[type=checkbox]").checked = true;
        });
        updateCount();
      }}, "Select all"));
      actionRow.appendChild(el("button", { class: "cms-btn cms-btn-ghost", onclick: () => {
        // Deselect all
        selected.clear();
        grid.querySelectorAll(".bb-import-card").forEach((c) => {
          c.style.borderColor = "#e5e7eb";
          c.style.background = "#fff";
          c.querySelector("input[type=checkbox]").checked = false;
        });
        updateCount();
      }}, "Deselect all"));
      body.appendChild(actionRow);

      foot.innerHTML = "";
      foot.appendChild(el("button", { class: "cms-btn cms-btn-ghost", onclick: () => {
        modal.hidden = true;
        resolve(null);
      }}, "Cancel"));
      foot.appendChild(el("button", { class: "cms-btn cms-btn-primary", onclick: () => {
        modal.hidden = true;
        const result = parsedBlocks.filter((_, i) => selected.has(i));
        resolve(result);
      }}, "Import " + (selected.size ? "(" + selected.size + ")" : "") + " selected"));

      modal.hidden = false;
    });
  }

  // -------------------------------------------------------------------------
  // B — Block library palette
  // -------------------------------------------------------------------------

  function buildPalette() {
    const wrap = el("div", { class: "bb-palette" });
    wrap.appendChild(el("div", { class: "bb-palette-label" }, "Add block"));

    for (const type of BLOCK_ORDER) {
      const def = BLOCK_TYPES[type];
      const btn = el("button", {
        class: "bb-palette-btn cms-btn",
        title: def.description,
        onclick: () => addBlock(type),
      }, [
        el("i", { class: "fa " + def.icon }),
        " " + def.label,
      ]);
      wrap.appendChild(btn);
    }

    return wrap;
  }

  function addBlock(type) {
    const block = createBlock(type);
    blocks.push(block);
    editingId = block._id;
    repaintCanvas();
    repaintEditPanel();
    notify();
    // Scroll canvas to new block
    setTimeout(() => {
      document.querySelector(`.bb-block[data-id="${block._id}"]`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }, 50);
  }

  // -------------------------------------------------------------------------
  // Canvas
  // -------------------------------------------------------------------------

  function buildCanvas() {
    const wrap = el("div", { class: "bb-canvas-wrap" });
    wrap.appendChild(el("div", { class: "bb-canvas-label" }, "Page blocks"));
    const canvas = el("div", { class: "bb-canvas", id: "bb-canvas" });
    wrap.appendChild(canvas);
    repaintCanvas(canvas);
    return wrap;
  }

  function repaintCanvas(canvas) {
    const c = canvas || document.getElementById("bb-canvas");
    if (!c) return;
    c.innerHTML = "";

    if (!blocks.length) {
      c.appendChild(el("div", { class: "bb-canvas-empty" }, [
        el("i", { class: "fa fa-cubes", style: "font-size:2rem;opacity:.3;display:block;margin-bottom:.5rem;" }),
        "Drop an HTML file above or click a block type to get started",
      ]));
      return;
    }

    blocks.forEach((block, idx) => {
      const def = BLOCK_TYPES[block.type] || { label: block.type, icon: "fa-cube" };
      const isEditing = block._id === editingId;

      const card = el("div", {
        class: "bb-block" + (isEditing ? " is-editing" : ""),
        "data-id": block._id,
      }, [
        // Preview thumbnail
        el("div", { class: "bb-block-thumb" }, [
          el("i", { class: "fa " + def.icon }),
        ]),
        // Info
        el("div", { class: "bb-block-info" }, [
          el("div", { class: "bb-block-type" }, def.label),
          el("div", { class: "bb-block-title" }, blockPreviewText(block)),
        ]),
        // Controls
        el("div", { class: "bb-block-controls" }, [
          el("button", { class: "cms-btn cms-btn-ghost", title: "Move up",   onclick: (e) => { e.stopPropagation(); moveBlock(idx, -1); } }, "↑"),
          el("button", { class: "cms-btn cms-btn-ghost", title: "Move down", onclick: (e) => { e.stopPropagation(); moveBlock(idx, +1); } }, "↓"),
          el("button", { class: "cms-btn cms-btn-ghost", title: "Duplicate", onclick: (e) => { e.stopPropagation(); duplicateBlock(idx); } }, [el("i", { class: "fa fa-copy" })]),
          el("button", { class: "cms-btn cms-btn-ghost", title: "Delete",    onclick: (e) => { e.stopPropagation(); deleteBlock(idx); } }, [el("i", { class: "fa fa-trash" })]),
        ]),
      ]);

      card.onclick = () => {
        editingId = block._id;
        repaintCanvas();
        repaintEditPanel();
      };

      c.appendChild(card);
    });
  }

  function blockPreviewText(block) {
    return block.heading || block.title || block.subheading || block.type;
  }

  function moveBlock(idx, dir) {
    const newIdx = idx + dir;
    if (newIdx < 0 || newIdx >= blocks.length) return;
    [blocks[idx], blocks[newIdx]] = [blocks[newIdx], blocks[idx]];
    repaintCanvas();
    notify();
  }

  function duplicateBlock(idx) {
    const copy = { ...JSON.parse(JSON.stringify(blocks[idx])), _id: crypto.randomUUID() };
    blocks.splice(idx + 1, 0, copy);
    editingId = copy._id;
    repaintCanvas();
    repaintEditPanel();
    notify();
  }

  function deleteBlock(idx) {
    if (!confirm("Remove this block?")) return;
    const removedId = blocks[idx]._id;
    blocks.splice(idx, 1);
    if (editingId === removedId) {
      editingId = null;
    }
    repaintCanvas();
    repaintEditPanel();
    notify();
  }

  // -------------------------------------------------------------------------
  // Edit panel — field editor for the selected block
  // -------------------------------------------------------------------------

  function buildEditPanel() {
    const panel = el("div", { class: "bb-edit-panel", id: "bb-edit-panel" });
    repaintEditPanel(panel);
    return panel;
  }

  function repaintEditPanel(panel) {
    const p = panel || document.getElementById("bb-edit-panel");
    if (!p) return;
    p.innerHTML = "";

    const block = blocks.find(b => b._id === editingId);
    if (!block) {
      p.appendChild(el("div", { class: "bb-edit-empty" }, "Select a block to edit its properties"));
      return;
    }

    const def = BLOCK_TYPES[block.type];
    if (!def) {
      p.appendChild(el("p", { class: "cms-note" }, "Unknown block type: " + block.type));
      return;
    }

    p.appendChild(el("div", { class: "bb-edit-header" }, [
      el("i", { class: "fa " + def.icon }),
      " " + def.label,
    ]));

    for (const field of def.fields) {
      p.appendChild(renderField(field, block, () => {
        repaintCanvas();
        notify();
      }));
    }
  }

  // -------------------------------------------------------------------------
  // Field renderers
  // -------------------------------------------------------------------------

  function renderField(field, block, onChange) {
    const wrap = el("div", { class: "cms-field" });
    wrap.appendChild(el("label", {}, field.label));

    switch (field.widget) {
      case "text":
        wrap.appendChild(el("input", {
          type: "text",
          value: block[field.key] ?? "",
          oninput: e => { block[field.key] = e.target.value; onChange(); },
        }));
        break;

      case "textarea":
        wrap.appendChild(el("textarea", {
          oninput: e => { block[field.key] = e.target.value; onChange(); },
        }, block[field.key] ?? ""));
        break;

      case "number":
        wrap.appendChild(el("input", {
          type: "number",
          value: block[field.key] ?? 0,
          step: "0.01",
          oninput: e => { block[field.key] = parseFloat(e.target.value) || 0; onChange(); },
        }));
        break;

      case "select":
        wrap.appendChild(el("select", {
          onchange: e => { block[field.key] = e.target.value; onChange(); },
        }, (field.options || []).map(opt =>
          el("option", { value: opt, ...(block[field.key] === opt ? { selected: "selected" } : {}) }, opt)
        )));
        break;

      case "image":
        wrap.appendChild(renderImageWidget(field, block, onChange));
        break;

      case "csv":
        // Comma-separated array stored as array
        const csvVal = Array.isArray(block[field.key]) ? block[field.key].join(", ") : (block[field.key] || "");
        wrap.appendChild(el("input", {
          type: "text",
          value: csvVal,
          placeholder: "Col1, Col2, Col3",
          oninput: e => {
            block[field.key] = e.target.value.split(",").map(s => s.trim());
            onChange();
          },
        }));
        wrap.appendChild(el("div", { class: "cms-field-hint" }, "Separate columns with commas"));
        break;

      case "tableRows":
        wrap.appendChild(renderTableRows(field, block, onChange));
        break;

      case "repeater":
        wrap.appendChild(renderRepeater(field, block, onChange));
        break;

      case "code":
        // Code/monospace textarea for raw HTML
        const codeArea = el("textarea", {
          style: "font-family:'Consolas','Courier New',monospace;font-size:.8rem;min-height:200px;white-space:pre;tab-size:2;",
          oninput: e => { block[field.key] = e.target.value; onChange(); },
        }, block[field.key] ?? "");
        wrap.appendChild(codeArea);
        wrap.appendChild(el("div", { class: "cms-field-hint" }, "Raw HTML content — edit carefully"));
        break;

      default:
        wrap.appendChild(el("input", {
          type: "text",
          value: JSON.stringify(block[field.key]),
          oninput: e => {
            try { block[field.key] = JSON.parse(e.target.value); } catch { block[field.key] = e.target.value; }
            onChange();
          },
        }));
    }

    return wrap;
  }

  function renderImageWidget(field, block, onChange) {
    const preview = el("img", {
      class: "cms-image-picker-preview",
      src: block[field.key] || "",
      alt: "",
      onerror: e => { e.target.style.opacity = "0"; },
    });
    const input = el("input", {
      type: "text",
      value: block[field.key] || "",
      style: "flex:1",
      oninput: e => {
        block[field.key] = e.target.value;
        preview.src = e.target.value;
        preview.style.opacity = "1";
        onChange();
      },
    });
    const pickBtn = el("button", {
      class: "cms-btn",
      type: "button",
      onclick: async () => {
        const picked = await pickImage();
        if (picked) {
          block[field.key] = picked;
          input.value = picked;
          preview.src = picked;
          preview.style.opacity = "1";
          onChange();
        }
      },
    }, "Pick");

    return el("div", { class: "cms-image-picker" }, [preview, input, pickBtn]);
  }

  function renderTableRows(field, block, onChange) {
    const rows = block[field.key] || [["", "", ""]];
    const headers = block.headers || [];
    const host = el("div", { class: "cms-repeater" });

    const repaint = () => {
      host.innerHTML = "";
      rows.forEach((row, ri) => {
        const rowEl = el("div", { class: "cms-repeater-item", style: "display:flex;gap:.35rem;align-items:center;" });
        headers.forEach((_, ci) => {
          rowEl.appendChild(el("input", {
            type: "text",
            value: row[ci] || "",
            style: "flex:1;min-width:60px;",
            placeholder: headers[ci] || "Col " + (ci + 1),
            oninput: e => { rows[ri][ci] = e.target.value; block[field.key] = rows; onChange(); },
          }));
        });
        rowEl.appendChild(el("button", {
          class: "cms-btn cms-btn-ghost",
          title: "Remove row",
          onclick: () => { rows.splice(ri, 1); block[field.key] = rows; repaint(); onChange(); },
        }, [el("i", { class: "fa fa-trash" })]));
        host.appendChild(rowEl);
      });
      host.appendChild(el("button", {
        class: "cms-btn cms-repeater-add",
        onclick: () => {
          rows.push(headers.map(() => ""));
          block[field.key] = rows;
          repaint();
          onChange();
        },
      }, [el("i", { class: "fa fa-plus" }), " Add row"]));
    };

    repaint();
    return host;
  }

  function renderRepeater(field, block, onChange) {
    const arr = block[field.key] || [];
    const schema = field.itemSchema || [];
    const host = el("div", { class: "cms-repeater" });

    const repaint = () => {
      host.innerHTML = "";
      arr.forEach((item, idx) => {
        const itemEl = el("div", { class: "cms-repeater-item" });
        itemEl.appendChild(el("div", { class: "cms-repeater-controls" }, [
          el("button", { class: "cms-btn cms-btn-ghost", onclick: () => { if (idx > 0) { [arr[idx-1], arr[idx]] = [arr[idx], arr[idx-1]]; block[field.key] = arr; repaint(); onChange(); } } }, "↑"),
          el("button", { class: "cms-btn cms-btn-ghost", onclick: () => { if (idx < arr.length-1) { [arr[idx+1], arr[idx]] = [arr[idx], arr[idx+1]]; block[field.key] = arr; repaint(); onChange(); } } }, "↓"),
          el("button", { class: "cms-btn cms-btn-ghost", onclick: () => { arr.splice(idx, 1); block[field.key] = arr; repaint(); onChange(); } }, [el("i", { class: "fa fa-trash" })]),
        ]));
        for (const subfield of schema) {
          const subWrap = el("div", { class: "cms-field" }, [el("label", {}, subfield.label)]);
          if (subfield.widget === "textarea") {
            subWrap.appendChild(el("textarea", {
              oninput: e => { item[subfield.key] = e.target.value; block[field.key] = arr; onChange(); },
            }, item[subfield.key] || ""));
          } else {
            subWrap.appendChild(el("input", {
              type: "text",
              value: item[subfield.key] || "",
              oninput: e => { item[subfield.key] = e.target.value; block[field.key] = arr; onChange(); },
            }));
          }
          itemEl.appendChild(subWrap);
        }
        host.appendChild(itemEl);
      });

      host.appendChild(el("button", {
        class: "cms-btn cms-repeater-add",
        onclick: () => {
          const seed = schema.reduce((o, f) => { o[f.key] = ""; return o; }, {});
          arr.push(seed);
          block[field.key] = arr;
          repaint();
          onChange();
        },
      }, [el("i", { class: "fa fa-plus" }), " Add item"]));
    };

    repaint();
    return host;
  }

  // -------------------------------------------------------------------------
  // Image picker (reuses modal from ui.js pattern)
  // -------------------------------------------------------------------------

  async function pickImage() {
    try {
      const { items } = await api.listImages();
      return new Promise(resolve => {
        const modal = document.getElementById("cms-modal");
        const title = document.getElementById("cms-modal-title");
        const body  = document.getElementById("cms-modal-body");
        const foot  = document.getElementById("cms-modal-foot");
        title.textContent = "Pick an image";
        body.innerHTML = "";
        foot.innerHTML = "";
        const grid = el("div", { class: "cms-image-grid" });
        for (const img of items) {
          const tile = el("div", { class: "cms-image-tile" }, [
            el("img", { src: img.url, alt: "" }),
            el("div", { class: "cms-image-tile-name" }, img.url.split("/").pop()),
          ]);
          tile.onclick = () => close(img.url);
          grid.appendChild(tile);
        }
        body.appendChild(grid);
        foot.appendChild(el("button", { class: "cms-btn cms-btn-ghost", onclick: () => close(null) }, "Cancel"));
        document.getElementById("cms-modal-close").onclick = () => close(null);
        function close(v) { modal.hidden = true; resolve(v); }
        modal.hidden = false;
      });
    } catch {
      return null;
    }
  }

  // -------------------------------------------------------------------------
  // Notify parent
  // -------------------------------------------------------------------------

  function notify() {
    if (typeof onChange === "function") {
      // Strip internal _id before returning (or keep it — harmless in JSON)
      onChange(blocks.map(b => {
        const { _id, ...rest } = b;
        return rest;
      }));
    }
  }

  // -------------------------------------------------------------------------
  // Public API
  // -------------------------------------------------------------------------

  return {
    getBlocks: () => blocks.map(b => { const { _id, ...rest } = b; return rest; }),
    setBlocks: (newBlocks) => {
      blocks = (newBlocks || []).map(b => ({ ...b, _id: b._id || crypto.randomUUID() }));
      editingId = null;
      repaintCanvas();
      repaintEditPanel();
    },
  };
}
