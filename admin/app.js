// app.js — v2: all routes including blocks, search, history
// NOTE: cmsNavToggle is defined in index.html as a plain <script> (not here)
// because ES modules cannot expose globals to inline onclick="" HTML attributes.

import * as dashboard  from "./views/dashboard.js";
import * as pagesList  from "./views/pages-list.js";
import * as pageEditor from "./views/page-editor.js";
import * as images     from "./views/images.js";
import * as navEditor  from "./views/nav-editor.js";
import * as newPage    from "./views/new-page.js";
import * as publish    from "./views/publish.js";
import * as blocks     from "./views/blocks.js";
import * as search     from "./views/search.js";
import * as history    from "./views/history.js";
import * as templates  from "./views/templates.js";
import * as mergeWizard from "./views/merge-wizard.js";
import { toast } from "./ui.js";

const main = document.getElementById("cms-main");

async function route() {
  const hash = location.hash.replace(/^#/, "") || "/";
  highlightNav(hash);
  try {
    if (hash === "/" || hash === "")       return await dashboard.render(main);
    if (hash === "/pages")                 return await pagesList.render(main);
    if (hash.startsWith("/page/"))         return await pageEditor.render(main, hash.slice(6));
    if (hash === "/images")                return await images.render(main);
    if (hash === "/nav")                   return await navEditor.render(main);
    if (hash === "/new")                   return await newPage.render(main);
    if (hash === "/publish")               return await publish.render(main);
    if (hash === "/blocks")                return await blocks.render(main);
    if (hash === "/templates")             return await templates.render(main);
    if (hash === "/merge" || hash.startsWith("/merge?")) return await mergeWizard.render(main);
    if (hash === "/search")                return await search.render(main);
    if (hash === "/history")               return await history.render(main, null);
    if (hash.startsWith("/history/"))      return await history.render(main, hash.slice(9));
    if (hash === "/readme") {
      main.innerHTML = `<iframe src="/admin/readme.html" style="width:100%;height:calc(100vh - 4rem);border:0;border-radius:8px;"></iframe>`;
      return;
    }
    main.innerHTML = "<h1>Not found</h1>";
  } catch (err) {
    console.error(err);
    main.innerHTML = "";
    const p = document.createElement("pre");
    p.style.color = "#dc2626";
    p.textContent = "Error: " + err.message + "\n\n" + (err.stack || "");
    main.appendChild(p);
    toast(err.message, { error: true });
  }
}

function highlightNav(hash) {
  for (const a of document.querySelectorAll(".cms-nav a, .cms-nav-group-items a, .cms-sidebar-foot a[data-route]")) {
    const r = a.dataset.route;
    if (!r) continue;
    const active =
      r === hash ||
      (r === "/pages"   && hash.startsWith("/page")) ||
      (r === "/blocks"  && hash === "/blocks") ||
      (r === "/templates" && hash === "/templates") ||
      (r === "/search"  && hash === "/search") ||
      (r === "/history" && hash.startsWith("/history")) ||
      (r === "/"        && (hash === "" || hash === "/"));
    a.classList.toggle("is-active", !!active);
    // Also ensure accordion is open when a child link is active
    if (active) {
      const group = a.closest(".cms-nav-group-items");
      if (group && group.hasAttribute("hidden")) {
        group.removeAttribute("hidden");
        const toggle = group.previousElementSibling;
        if (toggle) {
          toggle.setAttribute("aria-expanded", "true");
          const chevron = toggle.querySelector(".cms-nav-chevron");
          if (chevron) chevron.style.transform = "rotate(90deg)";
        }
      }
    }
  }
}

window.addEventListener("hashchange", route);
route();
