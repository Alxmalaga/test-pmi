/**
 * pmi-nav-fix.js — Navigation dropdown controller
 *
 * Bug fixed: all submenus were opening simultaneously because:
 *   1. .pmi-submenu had no position:absolute (flowed inline)
 *   2. JS was not closing others before opening a new one
 *   3. No outside-click listener to dismiss open dropdowns
 *
 * Strategy:
 *   - CSS handles hover on desktop (no JS delay, instant feel)
 *   - JS adds/removes .is-open class for click/touch (mobile + keyboard)
 *   - JS always calls closeAll() before opening a new dropdown
 *   - Click outside closes everything
 *   - Keyboard: Enter/Space opens, Escape closes, Tab closes
 *
 * Usage: <script src="/assets/js/pmi-nav-fix.js" defer></script>
 */

(function () {
  "use strict";

  // ── Selectors ────────────────────────────────────────────────────────────
  const DROPDOWN_CLASS  = "pmi-nav-dropdown";
  const OPEN_CLASS      = "is-open";
  const LINK_SEL        = ".pmi-nav-dropdown > .pmi-nav-link";

  // ── Helpers ───────────────────────────────────────────────────────────────

  function getAllDropdowns() {
    return document.querySelectorAll("." + DROPDOWN_CLASS);
  }

  function closeAll() {
    getAllDropdowns().forEach(function (item) {
      item.classList.remove(OPEN_CLASS);
      const link = item.querySelector(".pmi-nav-link");
      if (link) link.setAttribute("aria-expanded", "false");
    });
  }

  function openDropdown(item) {
    closeAll();
    item.classList.add(OPEN_CLASS);
    const link = item.querySelector(".pmi-nav-link");
    if (link) link.setAttribute("aria-expanded", "true");
  }

  function toggleDropdown(item) {
    if (item.classList.contains(OPEN_CLASS)) {
      closeAll();
    } else {
      openDropdown(item);
    }
  }

  function isOpen(item) {
    return item.classList.contains(OPEN_CLASS);
  }

  // ── Init ──────────────────────────────────────────────────────────────────

  function init() {
    const dropdowns = getAllDropdowns();

    dropdowns.forEach(function (item) {
      const link    = item.querySelector(".pmi-nav-link");
      const submenu = item.querySelector(".pmi-submenu");

      if (!link || !submenu) return;

      // Set initial ARIA attributes
      link.setAttribute("aria-haspopup", "true");
      link.setAttribute("aria-expanded", "false");
      if (!submenu.id) {
        submenu.id = "submenu-" + Math.random().toString(36).slice(2, 7);
      }
      link.setAttribute("aria-controls", submenu.id);

      // ── Click / touch toggle ───────────────────────────────────────────
      link.addEventListener("click", function (e) {
        // On desktop, if the link has a real href AND the dropdown is
        // already open, let the click navigate. Otherwise toggle.
        const hasHref = link.getAttribute("href") &&
                        link.getAttribute("href") !== "#";

        if (hasHref && isOpen(item)) {
          // Already open → navigate (don't prevent default)
          closeAll();
          return;
        }

        // Prevent navigation and toggle dropdown
        e.preventDefault();
        toggleDropdown(item);
      });

      // ── Keyboard support ───────────────────────────────────────────────
      link.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          toggleDropdown(item);
        }
        if (e.key === "Escape") {
          closeAll();
          link.focus();
        }
        // Tab out of an open dropdown closes it
        if (e.key === "Tab" && isOpen(item)) {
          closeAll();
        }
      });

      // ── Hover (desktop only) ──────────────────────────────────────────
      // CSS handles the visual transition via :hover already.
      // JS mirrors the state so ARIA stays in sync and
      // so clicking elsewhere after a hover-open still closes.
      let hoverTimer;
      item.addEventListener("mouseenter", function () {
        clearTimeout(hoverTimer);
        openDropdown(item);
      });
      item.addEventListener("mouseleave", function () {
        hoverTimer = setTimeout(function () {
          if (!isOpen(item)) return;
          // Only close via JS if not using CSS :hover
          // (in case CSS :hover is still the primary driver)
          item.classList.remove(OPEN_CLASS);
          link.setAttribute("aria-expanded", "false");
        }, 120);
      });
    });

    // ── Click outside → close all ────────────────────────────────────────
    document.addEventListener("click", function (e) {
      const nav = document.querySelector(".pmi-navigation");
      if (nav && !nav.contains(e.target)) {
        closeAll();
      }
    });

    // ── Escape anywhere → close all ──────────────────────────────────────
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeAll();
    });

    // ── Fix: remove any lingering inline opacity/visibility styles ───────
    // (the old JS may have set style="opacity:1; visibility:visible" directly)
    document.querySelectorAll(".pmi-submenu").forEach(function (sub) {
      sub.style.removeProperty("opacity");
      sub.style.removeProperty("visibility");
      sub.style.removeProperty("display");
    });
  }

  // Run after DOM ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
