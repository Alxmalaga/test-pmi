---
description: Refactor PMI header into a three-level floating navigation system
agent: agent
tools:
  - search/codebase
---

# Task: Refactor PMI Header — Three-Level Floating Navigation System

## Project structure (Vite)

**Important Context:** The Vite project root is located locally at `D:\pmi project\project-refactor\pmi-static-prototype`.

**Current State (as of April 2026):**
- `src/components/header.html` already exists (single-level navigation)
- `src/preview/header-preview.html` already exists (preview of three-level navigation)
- `src/js/header.js` and `src/js/i18n.js` do NOT exist yet
- `src/css/header.css` does NOT exist yet
- `src/js/routes.js` already exists — routing + internal link handler (exports `navigateTo`, `setupInternalLinks`, `initRoutes`)
- `src/js/content-pages.js` already exists — content page logic
- Vite dev server opens at `/pages/home/` (see `vite.config.js → server.open`)

```text
project-root/
├── src/                        ← Vite root (root: 'src')
│   ├── index.html              ← Root entry (key: 'root')
│   │
│   │  ── Pages served at /pages/<name>/  ──
│   ├── pages/
│   │   ├── home/index.html             ← served at /pages/home/
│   │   ├── services/index.html         ← served at /pages/services/
│   │   │   ├── blockchain/
│   │   │   ├── capital-markets/
│   │   │   ├── finance-risk/
│   │   │   ├── portfolio-management/
│   │   │   ├── strategy-development/   ← served at /pages/services/strategy-development/
│   │   │   └── technology-advisory/
│   │   ├── portfolio/index.html
│   │   │   ├── accounting-advisory/
│   │   │   ├── family-asset-management/
│   │   │   └── startup-funding/
│   │   └── consultoria-financiera/index.html
│   │       ├── servicios/
│   │       └── contacto/
│   │
│   │  ── Pages served at /<name>/  ──
│   ├── company/index.html              ← served at /company/
│   │   ├── mission-vision/
│   │   ├── profile/
│   │   ├── team/
│   │   └── value-proposition/
│   ├── services/index.html             ← served at /services/ (opening-markets, capital-raising only)
│   │   ├── capital-raising/
│   │   └── opening-markets/
│   ├── memberships/index.html          ← served at /memberships/
│   │   ├── copper/
│   │   ├── gold/
│   │   ├── how-it-works/
│   │   └── silver/
│   ├── investors/index.html            ← served at /investors/
│   │   ├── agro/
│   │   ├── information/
│   │   ├── manufacturing/
│   │   ├── mining-opportunities/
│   │   └── support/
│   ├── sectors/index.html              ← served at /sectors/
│   │   ├── agro/
│   │   ├── manufacturing/
│   │   └── mining/
│   ├── events/index.html               ← served at /events/
│   │   ├── financial/
│   │   ├── international/
│   │   └── mining/
│   ├── resources/index.html            ← served at /resources/
│   │   ├── insights/
│   │   ├── peruvian-market/
│   │   └── prd/
│   ├── contact/index.html              ← served at /contact/
│   └── portfolio/index.html            ← served at /portfolio/ (alias)
│
│   ├── js/
│   │   ├── main.js             ← Already exists, import header.js and i18n.js here
│   │   ├── navigation.js       ← Already exists (current navigation logic)
│   │   ├── routes.js           ← Already exists (routing, DO NOT remove imports)
│   │   ├── content-pages.js    ← Already exists (content page logic)
│   │   ├── header.js           ← CREATE this file (new three-level header logic)
│   │   └── i18n.js             ← CREATE this file (language switching)
│   ├── css/
│   │   ├── main.css            ← Already exists
│   │   ├── components.css      ← Already exists
│   │   └── header.css          ← CREATE this file (three-level header styles)
│   ├── components/
│   │   ├── header.html         ← Already exists (UPDATE to three-level structure)
│   │   └── footer.html         ← Already exists
│   └── preview/
│       └── header-preview.html ← Already exists (UPDATE to final three-level design)
├── assets/                     ← publicDir (images, fonts, etc.)
└── vite.config.js
```

> Use `#codebase` to confirm actual folder names before generating files.
> All script imports must use ES module syntax (`import`) — compatible with Vite.
> Font Awesome 4.x is loaded via `<link>` tag in each page `<head>` — do NOT bundle it.
> **Font Family:** Use `Open Sans` as primary font with fallbacks: `"Open Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.
> Import Open Sans from Google Fonts: `https://fonts.googleapis.com/css2?family=Open+Sans:wght@300;400;500;600;700&display=swap`
> The existing `src/components/header.html` must be updated to the three-level structure.
> The existing `src/preview/header-preview.html` must be updated to the final design.

---

## STEP 0 — Review current implementation

**Before making any changes**, review the existing files:
1. `src/components/header.html` - Current single-level navigation component
2. `src/preview/header-preview.html` - Existing three-level preview (needs updating)
3. `src/js/navigation.js` - Current navigation JavaScript logic
4. `src/js/main.js` - Main JavaScript entry point
5. `src/css/components.css` - Current component styles

## STEP 1 — Update the standalone preview

**Before modifying production files**, update the existing preview file:

```text
src/preview/header-preview.html
```

**Note:** A preview file already exists at this location. Review it first to understand the current implementation, then update it to match the requirements below.

This file must:
- Contain all HTML, CSS, and JavaScript **inline** (no external files).
- Include a mock hero section (full-viewport, dark background/image) so the floating nav effect is visible.
- Demonstrate all 3 levels of the header working correctly:
  1. Top bar (white background, contact info).
  2. Middle bar (Logo + Stats + Investor Relations CTA).
  3. Main Navigation (floating dark bar that morphs on scroll).
- Show the sticky transformation on scroll (width changing to 100%).
- Demonstrate all dropdown menus with animations (using the original menu structure).
- Demonstrate mobile menu behavior.
- Be openable directly in a browser with no build step (double-click or Live Server).

**Wait for confirmation before proceeding to production files.**

---

## Context & Architecture

The current header contains ONLY a main navigation bar.
Refactor it into a **three-level** system:

- **Level 1 (`.pmi-top-bar`)** — Top utility strip with a white background.
- **Level 2 (`.pmi-middle-bar`)** — NEW middle section holding the Logo on the left and Stats/CTA on the right.
- **Level 3 (`.pmi-header-main`)** — Existing main nav, converted to a floating/sticky glassmorphism bar. *No logo goes here.*

Rules:
- No external CSS or JS frameworks (no Bootstrap, Tailwind, jQuery).
- All class names follow the existing `pmi-*` BEM-style convention.
- No inline styles in production HTML output (CSS in `header.css` only).
- All JS uses vanilla ES6+ module syntax.

---

## CHANGE 1 — Create a new top bar (.pmi-top-bar)

Full-width strip placed at the very top. **It must have a white background.**
Layout: two columns (LEFT / RIGHT) via flexbox.

### LEFT — `.pmi-top-bar-left`

Left-to-right order:

```html
<div class="pmi-top-bar-left">
  <span class="pmi-top-bar-item">
    <i class="fa fa-map-marker pmi-top-bar-icon"></i> Jr. Verrochio 222 San Borja | Lima - Peru
  </span>
  <span class="pmi-top-bar-divider"></span>
  <span class="pmi-top-bar-item">
    <i class="fa fa-phone pmi-top-bar-icon"></i> +51-925038820
  </span>
</div>
```

### RIGHT — `.pmi-top-bar-right`

Strict left-to-right order, every group separated by `.pmi-top-bar-divider`:

```html
<div class="pmi-top-bar-right">
  <span class="pmi-top-bar-item">
    <i class="fa fa-envelope-o pmi-top-bar-icon"></i> 
    <a href="mailto:alxmalaga@hispeed.ch" class="pmi-top-bar-link">alxmalaga@hispeed.ch</a>
  </span>
  <span class="pmi-top-bar-divider"></span>
  <div class="pmi-top-bar-social">
    <a href="#" class="pmi-top-bar-social-icon"><i class="fa fa-facebook"></i></a>
    <a href="#" class="pmi-top-bar-social-icon"><i class="fa fa-linkedin"></i></a>
    <a href="#" class="pmi-top-bar-social-icon"><i class="fa fa-twitter"></i></a>
    <a href="#" class="pmi-top-bar-social-icon"><i class="fa fa-instagram"></i></a>
  </div>
  <span class="pmi-top-bar-divider"></span>
  <a href="/portfolio/" class="pmi-top-bar-link pmi-top-bar-portfolio">
    <i class="fa fa-briefcase pmi-top-bar-icon"></i> Portfolio
  </a>
  <span class="pmi-top-bar-divider"></span>
  <a href="/contact/" class="pmi-top-bar-link pmi-top-bar-contact">
    <i class="fa fa-envelope pmi-top-bar-icon"></i> Contact
  </a>
  <span class="pmi-top-bar-divider"></span>
  <!-- Language switcher: shows ONLY the active language; expands to dropdown on hover -->
  <div class="pmi-lang-switcher">
    <button class="pmi-lang-current-btn" id="pmi-lang-current-btn"
            aria-haspopup="listbox" aria-label="Select language">
      <span class="pmi-lang-current-label" id="pmi-lang-current-label">ES</span>
      <i class="fa fa-caret-down pmi-lang-caret"></i>
    </button>
    <div class="pmi-lang-dropdown-menu" role="listbox">
      <button class="pmi-lang-option pmi-lang-option--active" data-lang="es" role="option">Español (ES)</button>
      <button class="pmi-lang-option" data-lang="en" role="option">English (EN)</button>
      <button class="pmi-lang-option" data-lang="de" role="option">Deutsch (DE)</button>
    </div>
  </div>
</div>
```

### Top bar CSS

```css
.pmi-top-bar {
  background: #ffffff;
  color: #333333;
  font-size: 14px; /* Increased from 12px */
  padding: 12px 0; /* Increased from 8px 0 */
  width: 100%;
  z-index: 200;
  border-bottom: 1px solid #eeeeee;
  height: 48px; /* Explicit height for consistency */
}
.pmi-top-bar-inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 100%;
}
.pmi-top-bar-icon {
  color: #3a50d9;
  margin: 0 6px; /* Increased from 4px */
}
.pmi-top-bar-link, .pmi-top-bar-social-icon {
  color: #333333;
  text-decoration: none;
  transition: color 0.2s;
  font-weight: 500; /* Slightly bolder text */
}
.pmi-top-bar-link:hover, .pmi-top-bar-social-icon:hover {
  color: #3a50d9;
}
.pmi-top-bar-divider {
  width: 1px;
  height: 16px;
  background: #dddddd;
  margin: 0 12px;
}
/* Language dropdown styles */
.pmi-lang-dropdown {
  position: relative;
  display: inline-block;
}
.pmi-lang-dropdown-toggle {
  background: none;
  border: 1px solid #dddddd;
  border-radius: 4px;
  padding: 4px 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: #333333;
}
.pmi-lang-dropdown-toggle:hover {
  border-color: #3a50d9;
}
.pmi-lang-arrow {
  font-size: 12px;
  color: #666666;
}
.pmi-lang-dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  background: white;
  border: 1px solid #dddddd;
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
  min-width: 140px;
  display: none;
  z-index: 1000;
}
.pmi-lang-dropdown:hover .pmi-lang-dropdown-menu {
  display: block;
}
.pmi-lang-option {
  display: block;
  width: 100%;
  padding: 8px 12px;
  background: none;
  border: none;
  text-align: left;
  cursor: pointer;
  font-size: 13px;
  color: #333333;
}
.pmi-lang-option:hover {
  background: #f5f5f5;
  color: #3a50d9;
}
.pmi-lang-option--active {
  color: #3a50d9;
  font-weight: 600;
}
```

---

## CHANGE 2 — Create the Middle Bar (.pmi-middle-bar)

This is a NEW wrapper between the Top Bar and the Main Navigation. **The logo MUST be extracted from the old navigation and placed here.**

```html
<div class="pmi-middle-bar">
  <div class="pmi-container pmi-middle-inner">
    
    <div class="pmi-logo">
      <a href="/" aria-label="PMI Investment home">
        <img src="/src/assets/images/pmi-logo1.png" alt="PMI Investment">
      </a>
    </div>

    <div class="pmi-middle-stats">
      <div class="pmi-stat-box">
        <strong class="pmi-stat-title">Number #1</strong>
        <span class="pmi-stat-subtitle">in Peru</span>
      </div>
      <div class="pmi-stat-box">
        <strong class="pmi-stat-title">Industry Standard</strong>
        <span class="pmi-stat-subtitle">ISO 20022</span>
      </div>
      <div class="pmi-stat-box">
        <strong class="pmi-stat-title">Trusted By</strong>
        <span class="pmi-stat-subtitle">20,000 Customers</span>
      </div>
      <a href="/investors/" class="pmi-btn-investor">INVESTOR RELATIONS</a>
    </div>

  </div>
</div>
```

**CSS Requirements for Middle Bar:**
- Transparent/overlay background matching the hero.
- `.pmi-middle-bar`: `min-height: 152px; display: flex; align-items: center;`
- `.pmi-middle-inner`: `display: flex; justify-content: space-between; align-items: center; padding: 0; width: 100%;` (inside `.pmi-container` to stay symmetrical with non-sticky header width)
- `.pmi-middle-stats`: `display: flex; gap: 30px; align-items: center;`
- `.pmi-stat-title`: `display: block; font-size: 16px; color: #fff; font-weight: 600;`
- `.pmi-stat-subtitle`: `font-size: 13px; color: rgba(255,255,255,0.7);`
- `.pmi-btn-investor`: `background: #3a50d9; color: #fff; padding: 12px 28px; text-decoration: none; font-weight: bold; border-radius: 4px; transition: background 0.2s; font-size: 14px;`

---

## CHANGE 3 — The Main Navigation (.pmi-header-main)

This container holds **ONLY** the `<ul>` menu and the mobile toggle. Use the EXACT following menu structure (extracted from the current `header.html`):

```html
<div class="pmi-header-main" data-sticky-navigation>
  <div class="pmi-container">
    <nav class="pmi-navigation">

      <button class="pmi-menu-toggle" aria-label="Toggle menu">
        <span></span><span></span><span></span>
      </button>

      <ul class="pmi-nav-menu">
        <li class="pmi-nav-item"><a href="/" class="pmi-nav-link"><i class="fa fa-home" aria-hidden="true"></i> Home</a></li>
        
        <li class="pmi-nav-item pmi-nav-dropdown">
          <a href="/company/" class="pmi-nav-link">Our Company</a>
          <ul class="pmi-submenu">
            <li><a href="/company/profile/">Company Profile</a></li>
            <li><a href="/company/team/">About Our Team</a></li>
            <li><a href="/company/mission-vision/">Mission and Vision</a></li>
            <li><a href="/company/value-proposition/">Value Proposition</a></li>
          </ul>
        </li>

        <li class="pmi-nav-item pmi-nav-dropdown">
          <a href="/services/" class="pmi-nav-link">Our Services</a>
          <ul class="pmi-submenu">
            <li><a href="/services/opening-markets/">Opening Markets</a></li>
            <li><a href="/services/capital-raising/">Capital Raising</a></li>
            <li><a href="/pages/services/strategy-development/">Strategy Development</a></li>
          </ul>
        </li>

        <li class="pmi-nav-item pmi-nav-dropdown">
          <a href="/memberships/" class="pmi-nav-link">Memberships</a>
          <ul class="pmi-submenu">
            <li><a href="/memberships/how-it-works/">How does it work</a></li>
            <li><a href="/memberships/gold/">Gold Services</a></li>
            <li><a href="/memberships/silver/">Silver Services</a></li>
            <li><a href="/memberships/copper/">Copper Services</a></li>
          </ul>
        </li>

        <li class="pmi-nav-item pmi-nav-dropdown">
          <a href="/investors/" class="pmi-nav-link">Investors</a>
          <ul class="pmi-submenu">
            <li><a href="/investors/information/">Information for Investors</a></li>
            <li><a href="/investors/support/">Investor Support</a></li>
            <li><a href="/investors/mining-opportunities/">Mining Business Opportunities</a></li>
            <li><a href="/investors/agro/">Agro Business Opportunities</a></li>
            <li><a href="/investors/manufacturing/">Manufacturing Business Opportunities</a></li>
          </ul>
        </li>

        <li class="pmi-nav-item pmi-nav-dropdown">
          <a href="/sectors/" class="pmi-nav-link">Sectors</a>
          <ul class="pmi-submenu">
            <li><a href="/sectors/mining/">Mining</a></li>
            <li><a href="/sectors/agro/">Agriculture</a></li>
            <li><a href="/sectors/manufacturing/">Manufacturing</a></li>
          </ul>
        </li>

        <li class="pmi-nav-item pmi-nav-dropdown">
          <a href="/events/" class="pmi-nav-link">Events</a>
          <ul class="pmi-submenu">
            <li><a href="/events/international/">International</a></li>
            <li><a href="/events/financial/">Financial</a></li>
            <li><a href="/events/mining/">Mining</a></li>
          </ul>
        </li>

        <li class="pmi-nav-item pmi-nav-dropdown">
          <a href="/resources/" class="pmi-nav-link">Resources</a>
          <ul class="pmi-submenu">
            <li><a href="/resources/peruvian-market/">Peruvian Market</a></li>
            <li><a href="/resources/insights/">Insights</a></li>
            <li><a href="/resources/prd/">Prototype PRD</a></li>
          </ul>
        </li>

        <!-- consultoria-financiera is intentionally excluded from the main nav.
             It lives at /pages/consultoria-financiera/ with sub-pages /servicios/ and /contacto/.
             Add it here if it should be visible in the top navigation. -->
      </ul>
    </nav>
  </div>
</div>
```

### Navigation CSS (Floating vs Scrolled)

**Floating state (before scroll):**
```css
.pmi-header-main {
  position: absolute;
  top: calc(var(--pmi-top-height) + 152px + 16px);
  left: 50%;
  transform: translateX(-50%);
  width: calc(100% - 48px);
  max-width: 1200px;
  background: rgba(10, 20, 40, 0.85); /* High enough contrast */
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-radius: 8px;
  border: 1px solid rgba(255,255,255,0.12);
  transition: width 0.28s ease, max-width 0.28s ease,
    background-color 0.24s ease, backdrop-filter 0.24s ease, box-shadow 0.24s ease,
    border-radius 0.24s ease;
  will-change: width, max-width;
  z-index: 100;
  height: 68px;
}
```

**Scrolled/sticky state (OPTION 1 — width + height increase on scroll):**
```css
.pmi-header-main.pmi-header-scrolled {
  position: fixed;
  top: 0;
  left: 0 !important;
  right: 0;
  transform: none !important;
  width: 100%;
  max-width: none;
  height: 68px;
  background: rgba(10, 20, 40, 0.98); /* Full contrast */
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-radius: 0; /* No rounded corners when fixed */
  border: 1px solid rgba(255,255,255,0.12);
  border-top: 0;
  box-shadow: 0 8px 32px rgba(0,0,0,0.5);
  z-index: 999;
  margin: 0 !important;
  padding: 0 !important;
}

.pmi-header-main.pmi-header-scrolled .pmi-navigation {
  height: 100%;
}

.pmi-header-main.pmi-header-scrolled .pmi-nav-link {
  padding: 0 16px;
}

.pmi-navigation {
  height: 100%;
}

.pmi-nav-link {
  font-size: 16px;
  height: 100%;
  padding: 0 16px;
  display: inline-flex;
  align-items: center;
  transition: background 0.2s ease, color 0.2s ease;
}

.pmi-nav-menu {
  height: 100%;
  align-items: stretch;
}

.pmi-nav-item {
  height: 100%;
  display: flex;
  align-items: stretch;
}

.pmi-submenu li a {
  font-size: 15px;
}
```

**Key difference:** The scrolled state maintains centered positioning (`left: 50%; transform: translateX(-50%)`) while intentionally increasing width and height for emphasis.

To avoid sticky flicker/jump while scrolling up/down, implement a hysteresis window in JS (different thresholds for entering/leaving sticky state), for example `+/-24px`.

**Font Configuration:**
```css
:root {
  --pmi-font-family: "Open Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
}

body, .pmi-header-main, .pmi-nav-link, .pmi-top-bar, .pmi-stat-title, .pmi-stat-subtitle {
  font-family: var(--pmi-font-family);
}
```

**Nav internal layout — links centered, rounded wrapper:**
```css
.pmi-navigation {
  display: flex;
  align-items: center;
  justify-content: center; /* Nav links centered */
  padding: 0 16px;
  border-radius: 8px;
  height: 100%;
}
.pmi-nav-menu {
  display: flex;
  list-style: none;
  margin: 0;
  padding: 0;
  gap: 4px;
  justify-content: center;
}
```

---

## CHANGE 4 — Dropdown improvements

For every `.pmi-nav-dropdown > .pmi-nav-link`, append:
```html
<i class="fa fa-angle-down pmi-dropdown-arrow" aria-hidden="true"></i>
```
On parent hover: rotate arrow 180° with `transition: transform 0.25s ease`.

Ensure `.pmi-submenu` has a smooth hover reveal:
```css
.pmi-submenu {
  opacity: 0;
  transform: translateY(-6px);
  visibility: hidden;
  transition: opacity 0.25s ease, transform 0.25s ease, visibility 0.25s;
  background: rgba(10, 20, 40, 0.96);
  backdrop-filter: blur(10px);
}
.pmi-nav-dropdown:hover .pmi-submenu {
  opacity: 1;
  transform: translateY(0);
  visibility: visible;
}
```

---

## CHANGE 5 & 6 — JavaScript Logic (header.js & i18n.js)

**Note:** An existing `src/js/navigation.js` file contains current navigation logic. Either migrate its functionality to the new `header.js` or keep it separate.

**Important:** `src/js/routes.js` already exists and exports `navigateTo`, `setupInternalLinks`, and `initRoutes`. The new `header.js` must **not** duplicate or replace this module. `main.js` should continue to import from `routes.js` — only add new imports for `header.js` and `i18n.js`.

Create `src/js/header.js`:
- Dynamic sticky scroll logic with hysteresis: when scrolling past `.pmi-middle-bar`, add `.pmi-header-scrolled`; remove it only after scrolling above a slightly lower threshold (e.g., +/-24px window) to avoid jitter.
- Mobile menu toggle (`.pmi-menu-toggle` adds `.pmi-nav-open`).
- Mobile accordion logic for `.pmi-nav-dropdown`.
- Integrate with existing navigation logic from `navigation.js` if needed.

Create `src/js/i18n.js`:
- Detect language via `localStorage`, `navigator.languages`, or fallback to `es`.
- Bind click events to `.pmi-lang-btn` to update path and `localStorage`.

Export all as named functions and import them into `src/js/main.js`. Update `main.js` to import the new modules.

---

## CHANGE 7 — Mobile CSS (< 768px)

```css
@media (max-width: 767px) {
  .pmi-top-bar { display: none; }
  .pmi-middle-stats { display: none; } /* Hide stats on mobile, keep logo */
  .pmi-menu-toggle { display: flex; }
  .pmi-nav-menu { display: none; flex-direction: column; width: 100%; }
  .pmi-nav-menu.pmi-nav-open { display: flex; }
}
```

---

## Output — files to create/update

| # | File                        | Status      | Description                                           |
|---|-----------------------------|-------------|-------------------------------------------------------|
| 0 | `src/preview/header-preview.html` | **UPDATE**  | Update existing preview to final three-level design   |
| 1 | `src/components/header.html`| **UPDATE**  | Update existing component to three-level structure    |
| 2 | `src/css/header.css`        | **CREATE**  | All scoped CSS for top, middle and main nav           |
| 3 | `src/js/header.js`          | **CREATE**  | Sticky scroll (100% width morph), toggle, accordion   |
| 4 | `src/js/i18n.js`            | **CREATE**  | Language detection, redirect, switcher binding        |

**Integration Requirements:**
1. Update `src/js/main.js` to import the new `header.js` and `i18n.js` modules
2. Update `src/css/main.css` or create `src/css/header.css` and import it in main.css
3. Ensure the existing `src/js/navigation.js` logic is either migrated to `header.js` or kept separate
4. Test that all pages still work with the updated header component

**Rules:**
- No inline styles in production HTML (CSS in `header.css` only)
- No `!important` unless strictly necessary
- Font Awesome 4.x via `<link>` in `<head>` — do not import in JS
- All JS files use `export` / `import` (Vite ES module compatible)
- Add brief comments to each section of every file
- Maintain backward compatibility where possible
- Test on mobile (breakpoint: 768px) and desktop
- Validate that all dropdown menus work correctly
- Test the sticky scroll transformation (width change from `calc(100% - 48px)` to `calc(100% - 24px)`, with no jitter)
- Verify language switcher functionality
- Check that all links point to correct routes
- Ensure Font Awesome icons display correctly

---

## Summary of Applied Changes

### Level 1 (Top Bar):
1. **High-contrast text**: `color: #111111` (was `#333333`)
2. **Element spacing**: `gap: 0` on containers; all spacing from `.pmi-top-bar-divider` at `margin: 0 20px`
3. **Removed "Lima" dropdown** and hours text
4. **Address with icon**: "Jr. Verrochio 222 San Borja | Lima - Peru" with `fa-map-marker`
5. **Portfolio + Contact links** added to top bar after social icons, each with dividers
6. **Language switcher**: Shows ONLY the active language code in a bordered button; hover reveals dropdown with full language names (Español / English / Deutsch)

### Level 2 (Middle Bar):
1. **min-height: 152px** with `display: flex; align-items: center` for vertical centering
2. Inner container: `padding: 0; width: 100%` (no extra vertical padding)

### Level 3 (Main Navigation):
1. **Height increased and fixed in both states**: `56px` → `68px` (no jump when sticky toggles)
2. **Width behavior on scroll**: base state remains boxed (`calc(100% - 48px)`, `max-width: 1200px`), sticky state expands to full page width (`width: 100%`, `max-width: none`)
3. **Higher contrast on scroll**: background `rgba(10,20,40,0.85)` → `rgba(10,20,40,0.98)`; blur 14px → 20px
4. **Centered links (vertical + horizontal)**: `height: 100%` on nav row/items + `align-items: center` on links
5. **No jitter on scroll up/down**: sticky add/remove uses hysteresis threshold
6. **Contact removed** from main nav (lives in top bar)
```