---
description: Refactor PMI header into a two-level floating navigation system
agent: agent
tools:
  - codebase
---

# Task: Refactor PMI Header — Two-Level Floating Navigation System

## Project structure (Vite)

```
project-root/
├── src/                        ← Vite root (root: 'src')
│   ├── index.html              ← Root entry (key: 'root')
│   ├── pages/
│   │   ├── home/index.html
│   │   ├── company/
│   │   │   ├── index.html
│   │   │   ├── profile/index.html
│   │   │   ├── team/index.html
│   │   │   ├── mission-vision/index.html
│   │   │   └── value-proposition/index.html
│   │   ├── services/
│   │   ├── memberships/
│   │   ├── investors/
│   │   ├── sectors/
│   │   ├── events/
│   │   ├── resources/
│   │   ├── contact/
│   │   └── portfolio/
│   ├── js/
│   │   ├── main.js             ← Import header.js and i18n.js here
│   │   ├── header.js           ← CREATE this file
│   │   └── i18n.js             ← CREATE this file
│   ├── css/
│   │   └── header.css          ← CREATE this file
│   └── components/
│       └── header.html         ← CREATE this file (reusable snippet)
├── assets/                     ← publicDir (images, fonts, etc.)
└── vite.config.js
```

> Use `#codebase` to confirm actual folder names before generating files.
> If `src/js/` or `src/css/` do not exist yet, create them.
> All script imports must use ES module syntax (`import`) — compatible with Vite.
> Font Awesome 4.x is loaded via `<link>` tag in each page `<head>` — do NOT bundle it.

---

## STEP 0 — Generate a standalone preview FIRST

**Before creating or modifying any project file**, generate a single self-contained file:

```
src/preview/header-preview.html
```

This file must:
- Contain all HTML, CSS, and JavaScript **inline** (no external files)
- Include a mock hero section (full-viewport, dark gradient background)
  so the floating nav effect is visible
- Demonstrate all features listed in this prompt working correctly:
  - Top bar with all elements in the correct order
  - Floating glassmorphism main nav over the hero
  - Sticky transformation on scroll
  - All dropdown menus with animations
  - Language switcher (ES / EN / DE)
  - Contact CTA button in the main nav
- Be openable directly in a browser with no build step (double-click or Live Server)

**Wait for confirmation before proceeding to production files.**

---

## Context

The current header contains ONLY a main navigation bar.
Refactor it into a two-level system:

- **Level 1** — New full-width top bar (does not exist yet — build from scratch)
- **Level 2** — Existing main nav, converted to a floating/sticky glassmorphism bar

Rules:
- No external CSS or JS frameworks (no Bootstrap, Tailwind, jQuery)
- All class names follow the existing `pmi-*` BEM-style convention
- No inline styles in production HTML output
- All JS uses vanilla ES6+ module syntax

---

## Current header code (refactor this — do not delete)

```html
<header class="pmi-header pmi-sticky-navigation" data-sticky-navigation>
  <div class="pmi-container">
    <div class="pmi-header-wrap">

      <div class="pmi-logo">
        <a href="/" aria-label="PMI Investment home">
          <img src="__PMI_LOGO_URL__" alt="PMI Investment">
        </a>
      </div>

      <nav class="pmi-navigation">

        <button class="pmi-menu-toggle" aria-label="Toggle menu">
          <span></span>
          <span></span>
          <span></span>
        </button>

        <ul class="pmi-nav-menu">

          <li class="pmi-nav-item">
            <a href="/" class="pmi-nav-link">Home</a>
          </li>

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
              <li><a href="/services/strategy-development/">Strategy Development</a></li>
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

          <li class="pmi-nav-item">
            <a href="/contact/" class="pmi-nav-link">Contact</a>
          </li>

        </ul>
      </nav>

    </div>
  </div>
</header>
```

---

## CHANGE 1 — Create a new top bar (.pmi-top-bar)

Full-width strip placed **above** `.pmi-header-main`. Build from scratch.
Layout: two columns (LEFT / RIGHT) via flexbox.

### LEFT — `.pmi-top-bar-left`

Left-to-right order:

```html
<span class="pmi-top-bar-item">
  <i class="fa fa-map-marker pmi-top-bar-icon"></i>
  Jr. Calle 22 San Borja | Lima - Perú
</span>

<span class="pmi-top-bar-divider"></span>

<span class="pmi-top-bar-item">
  <i class="fa fa-phone pmi-top-bar-icon"></i>
  +51 XXX XXX XXX
</span>
```

### RIGHT — `.pmi-top-bar-right`

**Strict left-to-right order — do not alter:**

```html
<!-- 1. Email -->
<span class="pmi-top-bar-item">
  <i class="fa fa-envelope-o pmi-top-bar-icon"></i>
  <a href="mailto:alxmalaga@hispeed.ch" class="pmi-top-bar-link">alxmalaga@hispeed.ch</a>
</span>

<span class="pmi-top-bar-divider"></span>

<!-- 2. Social icons -->
<div class="pmi-top-bar-social">
  <a href="#" target="_blank" rel="noopener" class="pmi-top-bar-social-icon" title="Facebook">
    <i class="fa fa-facebook"></i>
  </a>
  <a href="#" target="_blank" rel="noopener" class="pmi-top-bar-social-icon" title="LinkedIn">
    <i class="fa fa-linkedin"></i>
  </a>
  <a href="#" target="_blank" rel="noopener" class="pmi-top-bar-social-icon" title="Twitter">
    <i class="fa fa-twitter"></i>
  </a>
  <a href="#" target="_blank" rel="noopener" class="pmi-top-bar-social-icon" title="Instagram">
    <i class="fa fa-instagram"></i>
  </a>
</div>

<span class="pmi-top-bar-divider"></span>

<!-- 3. Portfolio -->
<a href="/portfolio/" class="pmi-top-bar-link pmi-top-bar-nav-link">Portfolio</a>

<span class="pmi-top-bar-divider"></span>

<!-- 4. Contact -->
<a href="/contact/" class="pmi-top-bar-link pmi-top-bar-nav-link">Contact</a>

<span class="pmi-top-bar-divider"></span>

<!-- 5. Language switcher -->
<div class="pmi-lang-switcher">
  <button class="pmi-lang-btn" data-lang="es">ES</button>
  <span class="pmi-lang-sep">/</span>
  <button class="pmi-lang-btn" data-lang="en">EN</button>
  <span class="pmi-lang-sep">/</span>
  <button class="pmi-lang-btn" data-lang="de">DE</button>
</div>
```

Active language gets class `pmi-lang-btn--active`.

### Top bar CSS

```
.pmi-top-bar
  background:       #0d1b2a
  color:            rgba(255,255,255,0.72)
  font-size:        12px
  padding:          6px 0
  width:            100%
  z-index:          200

.pmi-top-bar-icon
  color:            #3a50d9
  font-size:        13px
  margin-right:     6px

.pmi-top-bar-divider
  display:          inline-block
  width:            1px
  height:           14px
  background:       rgba(255,255,255,0.2)
  margin:           0 10px
  vertical-align:   middle

.pmi-top-bar-link
  color:            rgba(255,255,255,0.72)
  text-decoration:  none
  transition:       color 0.2s
  &:hover → color: #ffffff

.pmi-top-bar-social-icon
  color:            rgba(255,255,255,0.6)
  margin:           0 4px
  font-size:        13px
  transition:       color 0.2s
  &:hover → color: #3a50d9

.pmi-lang-btn
  background:       none
  border:           none
  color:            rgba(255,255,255,0.6)
  font-size:        11px
  cursor:           pointer
  padding:          0 2px
  &:hover,
  &.pmi-lang-btn--active → color: #ffffff; font-weight: 600

@media (max-width: 767px)
  .pmi-top-bar → display: none
```

---

## CHANGE 2 — Wrap existing header into .pmi-header-main

Wrap `.pmi-logo` + `.pmi-navigation` inside:

```html
<div class="pmi-header-main"> ... </div>
```

### Navigation changes

- **REMOVE** the `<li>` for "Contact" from `.pmi-nav-menu`
  (it now lives in the top bar)
- **ADD** after the closing `</ul>`, still inside `<nav>`:

```html
<a href="/contact/" class="pmi-nav-cta">Contact Us</a>
```

CSS for `.pmi-nav-cta`:
```
background:     #3a50d9
color:          #ffffff
padding:        8px 20px
border-radius:  6px
font-weight:    600
font-size:      14px
white-space:    nowrap
text-decoration: none
transition:     background 0.2s, transform 0.15s
&:hover → background: #2c3fb8; transform: translateY(-1px)
```

- Keep ALL other nav items and dropdown submenus exactly as-is.

---

## CHANGE 3 — Floating glassmorphism style (.pmi-header-main)

### Before scroll — floating state

```
.pmi-header-main
  position:                 absolute
  top:                      52px        /* clears top bar (~36px) + 16px gap */
  left:                     50%
  transform:                translateX(-50%)
  width:                    calc(100% - 48px)
  max-width:                1200px
  z-index:                  100
  background:               rgba(10, 20, 40, 0.55)
  backdrop-filter:          blur(14px)
  -webkit-backdrop-filter:  blur(14px)
  border-radius:            12px
  box-shadow:               0 8px 32px rgba(0,0,0,0.28)
  padding:                  14px 28px
  border:                   1px solid rgba(255,255,255,0.08)
  transition:               all 0.3s ease
```

### After scroll — sticky state (`.pmi-header-scrolled` added by JS)

```
.pmi-header-main.pmi-header-scrolled
  position:       fixed
  top:            0
  left:           0
  right:          0
  transform:      none
  width:          100%
  max-width:      100%
  border-radius:  0
  background:     rgba(10, 20, 40, 0.92)
  padding:        8px 28px
  box-shadow:     0 4px 20px rgba(0,0,0,0.4)
```

When `.pmi-header-scrolled` is active, hide the top bar:
```
body.pmi-scrolled .pmi-top-bar
  transform:    translateY(-100%)
  transition:   transform 0.3s ease
```

---

## CHANGE 4 — Dropdown improvements

For every `.pmi-nav-dropdown > .pmi-nav-link`, append:
```html
<i class="fa fa-angle-down pmi-dropdown-arrow" aria-hidden="true"></i>
```
On parent hover: rotate arrow 180° with `transition: transform 0.25s ease`.

`.pmi-submenu` CSS:
```
Default (hidden):
  opacity:          0
  transform:        translateY(-6px)
  visibility:       hidden
  pointer-events:   none
  transition:       opacity 0.25s ease, transform 0.25s ease, visibility 0.25s

On hover (visible):
  opacity:          1
  transform:        translateY(0)
  visibility:       visible
  pointer-events:   auto

Container:
  background:       rgba(10, 20, 40, 0.96)
  backdrop-filter:  blur(10px)
  border-radius:    8px
  box-shadow:       0 12px 36px rgba(0,0,0,0.3)
  min-width:        220px
  padding:          8px 0

Items:
  padding:          10px 18px
  color:            rgba(255,255,255,0.82)
  font-size:        13.5px
  &:hover → background: rgba(58,80,217,0.15); color:#fff; border-left: 3px solid #3a50d9
```

---

## CHANGE 5 — src/js/header.js

Create `src/js/header.js` with three responsibilities:

### 5a — Sticky scroll

```js
// Read .pmi-top-bar height dynamically (or default 36px)
// scroll > threshold → add 'pmi-header-scrolled' to .pmi-header-main
//                    → add 'pmi-scrolled' to document.body
// scroll ≤ threshold → remove both classes
// Use passive scroll listener
```

### 5b — Mobile menu toggle

```js
// .pmi-menu-toggle click → toggle 'pmi-nav-open' on .pmi-navigation
// Toggle aria-expanded on the button
// Close menu on outside click
```

### 5c — Mobile dropdown accordion

```js
// if window.innerWidth < 768:
//   .pmi-nav-dropdown > .pmi-nav-link click → toggle 'pmi-dropdown-open' on parent <li>
//   (expands .pmi-submenu inline — accordion style)
// Desktop: CSS hover only, no JS needed
```

Export all as named functions. Import and call in `src/js/main.js` on `DOMContentLoaded`.

---

## CHANGE 6 — src/js/i18n.js

Create `src/js/i18n.js`.

### Language detection (priority order)

1. `localStorage.getItem('pmi-lang')`
2. `navigator.languages[0]` or `navigator.language` — first 2 chars, lowercase
3. Fallback: `'es'`

Supported: `['es', 'en', 'de']`

### detectAndRedirect()

```js
// Detect language via priority order
// If pathname does NOT start with /es/, /en/, or /de/:
//   → redirect to /{detectedLang}/ + rest of pathname
// If it already has the correct prefix: do nothing
```

### switchLanguage(lang)

```js
// Validate lang in ['es', 'en', 'de']
// Save: localStorage.setItem('pmi-lang', lang)
// Replace current lang segment in pathname, e.g. /en/company/ → /es/company/
// Navigate: window.location.href = newPath
```

### Bind switcher

```js
// On DOMContentLoaded:
//   query all [data-lang] in .pmi-lang-switcher
//   click → switchLanguage(btn.dataset.lang)
//   mark active: add 'pmi-lang-btn--active' to matching button
```

Export: `detectAndRedirect`, `switchLanguage`.

---

## CHANGE 7 — Mobile CSS (< 768px)

```
.pmi-top-bar              → display: none
.pmi-menu-toggle          → display: flex
.pmi-nav-menu             → hidden; slides down when .pmi-nav-open is present
.pmi-nav-menu (open)      → display: flex; flex-direction: column; width: 100%
.pmi-submenu              → collapsed; expands via .pmi-dropdown-open (height + opacity)
.pmi-nav-cta              → display: block; margin: 16px auto; text-align: center
.pmi-lang-switcher        → visible at bottom of mobile menu panel
```

---

## Output — files to generate

| # | File                        | Description                                           |
|---|-----------------------------|-------------------------------------------------------|
| 0 | `src/preview/header-preview.html` | **Standalone preview — generate this FIRST**    |
| 1 | `src/components/header.html`| Reusable HTML snippet (top bar + main nav)            |
| 2 | `src/css/header.css`        | All scoped CSS for `.pmi-top-bar` + `.pmi-header-main`|
| 3 | `src/js/header.js`          | Sticky scroll, mobile toggle, accordion dropdowns     |
| 4 | `src/js/i18n.js`            | Language detection, redirect, switcher binding        |

Rules:
- No inline styles in production HTML (CSS in `header.css` only)
- No `!important` unless strictly necessary
- Font Awesome 4.x via `<link>` in `<head>` — do not import in JS
- All JS files use `export` / `import` (Vite ES module compatible)
- Add brief comments to each section of every file

---

## Design goal

A fintech-grade two-level header for an investment platform:
- **Top bar**: compact utility strip — address, phone, email, social icons,
  Portfolio, Contact, language switcher (ES/EN/DE)
- **Main nav**: glassmorphism floating card on the hero, morphs into a
  solid fixed sticky bar on scroll
- Optimized for investor trust, clarity, and conversion
