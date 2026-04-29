---
description: >
  PMI Investment – Propagate the three-level navigation header to every
  index.html in the project (all depths), and ensure any future page added
  automatically inherits the correct header without manual edits.
applyTo:
  - "**/*.html"
  - "components/header.html"
  - "assets/**/*.css"
  - "assets/**/*.js"
---

# PMI Header — Component Propagation to All Pages (Future-Proof)

## ⚡ HOW TO EXECUTE THIS IN VS CODE + GITHUB COPILOT

### Prerequisites
- VS Code with GitHub Copilot extension installed and signed in
- Project open at: `D:\pmi project\test` (current workspace)
- Save this file as: `.github/copilot-instructions.md` inside that project root
- Copilot Chat panel open: press `Ctrl+Alt+I`

---

### EXECUTION FLOW — 4 Phases

```
PHASE 0 → Generate standalone preview page  (no project changes)
          ↓ Open in browser → verify visually
          ↓ Type "confirmed, run phase 1" in Copilot Chat
PHASE 1 → Apply CSS + JS changes only       (header.css, header.js, main.js)
          ↓ npm run dev → verify in browser
          ↓ Type "confirmed, run phase 2" in Copilot Chat
PHASE 2 → Audit + patch all index.html      (batches of 5, confirm each)
          ↓
PHASE 3 → Final audit report
```

---

### PHASE 0 — Generate the preview (paste into Copilot Chat)

Open Copilot Chat with `Ctrl+Alt+I` and paste:

```
@workspace Generate ONLY the file preview/header-nav-preview.html
using the full spec in .github/copilot-instructions.md (CHANGE 1–8).

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
FILE REQUIREMENTS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- Completely standalone: all CSS and JS inline in one file
- External CDN only: Google Fonts + Font Awesome 4.7
- Read actual nav items from components/header.html (#codebase)
- Read CSS variables from assets/ CSS files (#codebase)
- Do NOT modify any other project file
- After generating, stop and wait for confirmation

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
LEVEL 1 — TOP BAR  (white background, height: 48px)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
LEFT side (flex row):
  [fa-map-marker] Jr. Verrochio 222 San Borja | Lima - Peru
  [divider]
  [fa-phone] +51-925038820

RIGHT side (flex row, items separated by dividers):
  [fa-envelope-o] alxmalaga@hispeed.ch  (mailto link)
  [divider]
  [fa-facebook] [fa-linkedin] [fa-twitter] [fa-instagram]  (aria-label each)
  [divider]
  [fa-briefcase] Portfolio  → href="/portfolio/"
  [divider]
  [fa-envelope] Contact     → href="/contact/"
  [divider]
  Language switcher button showing active code (ES / EN / DE)
    → dropdown on hover: Español (ES) | English (EN) | Deutsch (DE)

Top bar link/icon colors: #111111 default → #3a50d9 on hover
Icons use class: pmi-top-bar-icon (color: #3a50d9)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
LEVEL 2 — MIDDLE BAR  (transparent over hero, min-height: 152px)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
LEFT:  PMI logo image placeholder (64px height grey box if image missing)
RIGHT: Three stat boxes + CTA button
  Stat boxes: "Number #1 / in Peru" | "Industry Standard / ISO 20022" |
              "Trusted By / 20,000 Customers"
  CTA button: "INVESTOR RELATIONS" → href="/investors/"

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
LEVEL 3 — MAIN NAV BAR
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Nav items (from header.html #codebase — do NOT include Contact here):
  Home | Our Company ▾ | Our Services ▾ | Memberships ▾ |
  Investors ▾ | Sectors ▾ | Events ▾ | Resources ▾

DEFAULT STATE (page at top):
  Background:  #3a50d9  (solid blue, no blur)
  Box shadow:  0 2px 12px rgba(58,80,217,0.30)
  Link color:  #99b0ee
  Link hover:  color #ffffff + background rgba(255,255,255,0.12) + border-radius 4px
  Width:       calc(100% - 48px), max-width 1200px, centered, border-radius 8px

SCROLLED STATE (.pmi-header-scrolled, triggered after middle bar):
  Background:  #2e42c4  (10% darker blue)
  Box shadow:  0 4px 24px rgba(30,42,150,0.45)
  Link color:  #99b0ee  (same as default)
  Link hover:  color #ffffff + background rgba(255,255,255,0.12)
  Width:       100%, max-width none, border-radius 0, position fixed top 0

ACTIVE LINK (simulate /company/ as current page):
  Color: #ffffff + border-bottom: 2px solid rgba(255,255,255,0.80)

DROPDOWN ARROW:
  Appended to every parent nav link: <i class="fa fa-angle-down pmi-dropdown-arrow">
  On parent hover: rotate 180deg (transition 0.25s ease)

SUBMENU (.pmi-submenu):
  Background:    #ffffff
  Border-top:    3px solid #3a50d9
  Border:        1px solid rgba(58,80,217,0.12)
  Border-radius: 0 0 6px 6px
  Box-shadow:    0 8px 24px rgba(0,0,0,0.12)
  Reveal:        opacity 0→1 + translateY(-6px→0) on parent hover (0.25s ease)

  Link default:  color #2d3748, padding 10px 18px, font-size 14px, font-weight 500
                 border-bottom: 1px solid rgba(0,0,0,0.05) between items
  Link hover:    color #3a50d9 + padding-left 26px + background rgba(58,80,217,0.07)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
MOBILE  (max-width: 767px)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- Top bar: hidden (display: none)
- Middle bar stats: hidden, keep logo only
- Hamburger toggle (3 spans): visible, opens/closes nav menu
- Nav menu: stacks vertically, dropdowns accordion on click
- Submenus: expand inline (no absolute positioning)

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
EXTRAS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- Hero section: dark bg with mining-themed placeholder text, min-height 100vh
- Filler section: min-height 200vh so sticky scroll transition is testable
- Sticky JS: hysteresis ±24px to avoid jitter on scroll direction change
- Yellow banner pinned at very top: "⚠ PREVIEW ONLY — not a production file"
- Font: Open Sans from Google Fonts
- Font family fallback: "Open Sans", -apple-system, BlinkMacSystemFont,
  "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif
```

**Then in VS Code:**
1. Right-click `preview/header-nav-preview.html` in the Explorer sidebar
2. Click **"Open with Live Server"** — or press `Alt+L Alt+O` if Live Server extension is installed
3. Test: scroll, hover all links, check mobile at 375px width (DevTools `Ctrl+Shift+M`)
4. When satisfied, go back to Copilot Chat and type:

```
confirmed, run phase 1
```

---

### PHASE 1 — Apply CSS and JS changes

Open **Copilot Edits** with `Ctrl+Shift+I`, then:

1. Click **"+ Add Files"** button (top of the Edits panel) and add:
   - `assets/` CSS files (create header.css if needed)
   - `assets/` JS files (create header.js and main.js if needed)

2. Paste this prompt into the Edits input:

```
Apply the following changes from .github/copilot-instructions.md,
only to the files currently in the working set:

1. Append the CHANGE 4 CSS block to assets/ CSS files
   (create header.css if needed with white bg default, dark scrolled, 
   hover colors, dropdown arrow, submenu hover, active indicator)

2. Add loadHeader() and markActiveNavLink() to assets/ JS files
   (create header.js if needed) as shown in CHANGE 1 and CHANGE 3 — 
   do NOT remove any existing functions (initStickyNav, bindMobileMenu, bindLanguageSwitcher)

3. Update assets/ JS files (create main.js if needed) as shown in CHANGE 2:
   import loadHeader and await it in DOMContentLoaded —
   do NOT remove any existing imports or logic

Do NOT touch any index.html files yet.
Do NOT modify routes.js, navigation.js, or content-pages.js.
Show a summary of what was changed in each file.
```

3. Click **"Apply"** — Copilot will show a diff for each file
4. Review each diff and click **"Accept"** per file
5. In VS Code terminal run: `npm run dev`
6. Open `http://localhost:3000/pages/home/` and verify the header
7. When satisfied, go back to Copilot Chat (`Ctrl+Alt+I`) and type:

```
confirmed, run phase 2
```

---

### PHASE 2 — Audit and patch all index.html files

In **Copilot Chat** (`Ctrl+Alt+I`) paste:

```
@workspace Use #codebase to find every index.html in the workspace
excluding preview/ and components/

Process them in batches of 5. For each batch:
1. Show me a table listing each file and which of these it is missing:
   - <div id="pmi-header-root"></div> in body
   - /css/header.css link (absolute path)
   - /css/main.css link (absolute path)
   - Font Awesome CDN link
   - Google Fonts Open Sans link
   - <script type="module" src="/js/main.js"></script> before </body>

2. Flag any file that has:
   - Hardcoded <nav class="pmi-navigation"> markup
   - ../ relative paths for CSS or JS

3. Apply the fixes for that batch
4. Wait for me to type "next batch" before continuing

Follow the CHANGE 5 checklist in the instructions.
Start with the first batch now.
```

After each batch Copilot pauses — review, then type `next batch` to continue.

---

### PHASE 3 — Final validation report

In **Copilot Chat** paste:

```
@workspace Run a final audit using #codebase and report:

1. List any index.html outside preview/ that still contains
   <nav class="pmi-navigation"> — should be zero
2. List any index.html missing <div id="pmi-header-root"></div>
3. List any index.html using ../ relative paths for CSS or JS
4. Confirm loadHeader() is exported from header.js
5. Confirm main.js imports and awaits loadHeader()
6. Total pages updated vs total pages found

Format as a short markdown table. Flag any issues as [ACTION NEEDED].
```

---

## Core Principle

> The navigation HTML must live in ONE place only: `components/header.html`.
> Every `index.html` loads it dynamically via fetch(). Adding a menu item
> or a new page requires editing only `components/header.html`.

---

## Project Context

- **Project root:** Current workspace (`D:\pmi project\test`)
- **Auto-discovery:** All `index.html` files in the workspace should use the header component
- **Dev server:** `npm run dev` starts live-server on `index.html`
- **Class convention:** BEM-style `pmi-*` prefix only
- **No frameworks:** Vanilla CSS + ES6 modules only
- **Font Awesome:** 4.x via CDN `<link>` in HTML — never in JS/CSS bundles

### CSS Variables (to be added to `assets/` CSS files)
```css
:root {
  --pmi-blue:                #3a50d9;
  --pmi-dark:                rgba(10, 20, 40, 0.85);
  --pmi-dark-solid:          rgba(10, 20, 40, 0.98);
  --pmi-text-dark:           #111111;
  --pmi-top-height:          48px;
  --pmi-main-height:         68px;
  --pmi-font-family:         "Open Sans", -apple-system, BlinkMacSystemFont,
                             "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;

  /* NAV BAR — blue background in BOTH default and scrolled states */
  --pmi-nav-bg:              #3a50d9;

  /* NAV LINKS — default color #99b0ee, hover goes to white */
  --pmi-nav-link-color:      #99b0ee;
  --pmi-nav-link-hover:      #ffffff;

  /* SUBMENU — white background with dark readable text */
  --pmi-submenu-bg:          #ffffff;
  --pmi-submenu-text:        #2d3748;
  --pmi-submenu-hover-text:  #3a50d9;
  --pmi-submenu-hover-bg:    rgba(58, 80, 217, 0.07);
}
```

---

## CHANGE 1 — `loadHeader()` — add to `assets/` JS files (create header.js if needed)

```javascript
// === HEADER COMPONENT LOADER ===
// Fetches /components/header.html and injects into #pmi-header-root.
// Absolute /path works at ALL folder depths
export async function loadHeader() {
  const root = document.getElementById('pmi-header-root');
  if (!root) return;

  try {
    const res = await fetch('/components/header.html');
    if (!res.ok) throw new Error(`Header fetch failed: ${res.status}`);
    root.innerHTML = await res.text();
  } catch (err) {
    console.error('[PMI] Could not load header component:', err);
    return;
  }

  // Run all header behaviors after DOM injection
  initStickyNav();
  bindMobileMenu();
  bindLanguageSwitcher();
  markActiveNavLink();
}
```

---

## CHANGE 2 — Update `assets/` JS files (create main.js if needed)

```javascript
// ADD these imports — do not remove existing ones
import { loadHeader } from './header.js';
import { initRoutes, setupInternalLinks } from './routes.js';

document.addEventListener('DOMContentLoaded', async () => {
  await loadHeader();       // must await — nav DOM needed by other modules
  initRoutes();
  setupInternalLinks();
  // keep any other existing calls below
});
```

---

## CHANGE 3 — `markActiveNavLink()` — add to `assets/` JS files (create header.js if needed)

```javascript
// === ACTIVE NAV LINK DETECTION ===
// Works for any current URL depth — /company/, /company/profile/, etc.
// Also works for all future pages with no code changes needed.
function markActiveNavLink() {
  const currentPath = window.location.pathname;

  document.querySelectorAll('.pmi-nav-link, .pmi-submenu a').forEach(link => {
    const linkPath = new URL(link.href, window.location.origin).pathname;
    const isActive = linkPath !== '/'
      ? currentPath === linkPath || currentPath.startsWith(linkPath)
      : currentPath === '/';

    if (isActive) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');

      // Also highlight parent dropdown if active link is in a submenu
      const parentDropdown = link.closest('.pmi-nav-dropdown');
      if (parentDropdown) {
        const parentLink = parentDropdown.querySelector(':scope > .pmi-nav-link');
        if (parentLink) parentLink.classList.add('active');
      }
    }
  });
}
```

---

## CHANGE 4 — CSS to append to `assets/` CSS files

```css
/* ============================================================
   PMI HEADER — Nav bar, link colors, submenu redesign
   Updated: both default and scrolled states share blue bg (#3a50d9)
   Link color: #99b0ee default → #ffffff on hover
   Submenu: white background with dark readable text
   ============================================================ */

/* === NAV BAR: Blue background — BOTH default and scrolled states === */
.pmi-header-main,
.pmi-header-main.pmi-header-scrolled {
  background: var(--pmi-nav-bg);            /* #3a50d9 */
  box-shadow: 0 2px 12px rgba(58, 80, 217, 0.30);
  backdrop-filter: none;
  -webkit-backdrop-filter: none;
}

/* Scrolled state: slightly deeper blue + stronger shadow for depth */
.pmi-header-main.pmi-header-scrolled {
  background: #2e42c4;                      /* 10% darker than #3a50d9 */
  box-shadow: 0 4px 24px rgba(30, 42, 150, 0.45);
}

/* === NAV LINK COLORS — #99b0ee in both states === */
.pmi-header-main .pmi-nav-link,
.pmi-header-main.pmi-header-scrolled .pmi-nav-link {
  color: var(--pmi-nav-link-color);         /* #99b0ee */
  transition: color 0.22s ease, background 0.22s ease;
}

/* === HOVER: white text in both states === */
.pmi-header-main .pmi-nav-link:hover,
.pmi-header-main .pmi-nav-dropdown:hover > .pmi-nav-link,
.pmi-header-main.pmi-header-scrolled .pmi-nav-link:hover,
.pmi-header-main.pmi-header-scrolled .pmi-nav-dropdown:hover > .pmi-nav-link {
  color: var(--pmi-nav-link-hover);         /* #ffffff */
  background: rgba(255, 255, 255, 0.12);
  border-radius: 4px;
}

/* === DROPDOWN ARROW ROTATION === */
.pmi-dropdown-arrow {
  display: inline-block;
  margin-left: 4px;
  transition: transform 0.25s ease;
}
.pmi-nav-dropdown:hover .pmi-dropdown-arrow {
  transform: rotate(180deg);
}

/* === SUBMENU: White background, dark text === */
.pmi-submenu {
  background: var(--pmi-submenu-bg);        /* #ffffff */
  border: 1px solid rgba(58, 80, 217, 0.12);
  border-top: 3px solid var(--pmi-blue);    /* blue accent top border */
  border-radius: 0 0 6px 6px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.pmi-submenu li a {
  display: block;
  color: var(--pmi-submenu-text);           /* #2d3748 — dark readable */
  padding: 10px 18px;
  font-size: 14px;
  font-weight: 500;
  text-decoration: none;
  transition: color 0.2s ease, padding-left 0.2s ease, background 0.2s ease;
  border-bottom: 1px solid rgba(0, 0, 0, 0.05);
}

.pmi-submenu li:last-child a {
  border-bottom: none;
}

/* Submenu hover: slide right + blue text + light blue bg */
.pmi-submenu li a:hover {
  color: var(--pmi-submenu-hover-text);     /* #3a50d9 */
  padding-left: 26px;
  background: var(--pmi-submenu-hover-bg);  /* rgba(58,80,217,0.07) */
}

/* === ACTIVE PAGE INDICATOR — white text + white underline === */
.pmi-header-main .pmi-nav-link.active,
.pmi-header-main .pmi-nav-link[aria-current="page"],
.pmi-header-main.pmi-header-scrolled .pmi-nav-link.active,
.pmi-header-main.pmi-header-scrolled .pmi-nav-link[aria-current="page"] {
  color: #ffffff;
  border-bottom: 2px solid rgba(255, 255, 255, 0.80);
}
```

---

## CHANGE 5 — Checklist for every `index.html`

**Must have in `<head>`:**
```html
<link rel="stylesheet" href="/css/header.css" />
<link rel="stylesheet" href="/css/main.css" />
<link rel="stylesheet" href="https://maxcdn.bootstrapcdn.com/font-awesome/4.7.0/css/font-awesome.min.css" />
<link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
```

**Must have in `<body>` (first child, before content):**
```html
<div id="pmi-header-root"></div>
```

**Must have before `</body>`:**
```html
<script type="module" src="/js/main.js"></script>
```

**Must NOT have (except `components/header.html` and `preview/`):**
- `<nav class="pmi-navigation">` hardcoded in page files
- `../` or `../../` relative paths for CSS or JS

---

## CHANGE 6 — Shell for ALL future new pages

```html
<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Page Title | PMI Investment</title>
  <link rel="stylesheet" href="/css/header.css" />
  <link rel="stylesheet" href="/css/main.css" />
  <link rel="stylesheet" href="https://maxcdn.bootstrapcdn.com/font-awesome/4.7.0/css/font-awesome.min.css" />
  <link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
</head>
<body>
  <div id="pmi-header-root"></div>

  <main class="pmi-page-content">
    <!-- page content here -->
  </main>

  <script type="module" src="/js/main.js"></script>
</body>
</html>
```

**To add a new nav link:** edit only `components/header.html`
**To restyle the nav:** edit only `assets/` CSS files
**No other files need changing.**

---

## CHANGE 7 — Canonical top bar HTML (`components/header.html`)

The `.pmi-top-bar` block must match this structure exactly.
Replace any existing top bar markup in `components/header.html` with:

```html
<div class="pmi-top-bar">
  <div class="pmi-container pmi-top-bar-inner">

    <!-- LEFT: address + phone -->
    <div class="pmi-top-bar-left">
      <span class="pmi-top-bar-item">
        <i class="fa fa-map-marker pmi-top-bar-icon"></i>
        Jr. Verrochio 222 San Borja | Lima - Peru
      </span>
      <span class="pmi-top-bar-divider"></span>
      <span class="pmi-top-bar-item">
        <i class="fa fa-phone pmi-top-bar-icon"></i>
        +51-925038820
      </span>
    </div>

    <!-- RIGHT: email | social icons | Portfolio | Contact | lang switcher -->
    <div class="pmi-top-bar-right">

      <span class="pmi-top-bar-item">
        <i class="fa fa-envelope-o pmi-top-bar-icon"></i>
        <a href="mailto:alxmalaga@hispeed.ch" class="pmi-top-bar-link">
          alxmalaga@hispeed.ch
        </a>
      </span>

      <span class="pmi-top-bar-divider"></span>

      <div class="pmi-top-bar-social">
        <a href="#" class="pmi-top-bar-social-icon" aria-label="Facebook">
          <i class="fa fa-facebook"></i>
        </a>
        <a href="#" class="pmi-top-bar-social-icon" aria-label="LinkedIn">
          <i class="fa fa-linkedin"></i>
        </a>
        <a href="#" class="pmi-top-bar-social-icon" aria-label="Twitter">
          <i class="fa fa-twitter"></i>
        </a>
        <a href="#" class="pmi-top-bar-social-icon" aria-label="Instagram">
          <i class="fa fa-instagram"></i>
        </a>
      </div>

      <span class="pmi-top-bar-divider"></span>

      <a href="/portfolio/" class="pmi-top-bar-link pmi-top-bar-portfolio">
        <i class="fa fa-briefcase pmi-top-bar-icon"></i> Portfolio
      </a>

      <span class="pmi-top-bar-divider"></span>

      <!-- Contact lives here in the top bar — NOT in the main nav -->
      <a href="/contact/" class="pmi-top-bar-link pmi-top-bar-contact">
        <i class="fa fa-envelope pmi-top-bar-icon"></i> Contact
      </a>

      <span class="pmi-top-bar-divider"></span>

      <!-- Language switcher -->
      <div class="pmi-lang-switcher">
        <button
          class="pmi-lang-current-btn"
          id="pmi-lang-current-btn"
          aria-haspopup="listbox"
          aria-label="Select language"
        >
          <span class="pmi-lang-current-label" id="pmi-lang-current-label">ES</span>
          <i class="fa fa-caret-down pmi-lang-caret"></i>
        </button>
        <div class="pmi-lang-dropdown-menu" role="listbox">
          <button class="pmi-lang-option pmi-lang-option--active" data-lang="es" role="option">
            Español (ES)
          </button>
          <button class="pmi-lang-option" data-lang="en" role="option">
            English (EN)
          </button>
          <button class="pmi-lang-option" data-lang="de" role="option">
            Deutsch (DE)
          </button>
        </div>
      </div>

    </div><!-- /.pmi-top-bar-right -->
  </div><!-- /.pmi-container -->
</div><!-- /.pmi-top-bar -->
```

> **Rule:** Contact link lives exclusively in the top bar — never in the main nav.
> Social links default to `href="#"` — update to real URLs when available.
> Instagram uses `fa-instagram` (requires Font Awesome 4.x — already loaded).

---

## CHANGE 8 — Remove Contact from main nav (`components/header.html`)

Find and **delete** this `<li>` block from inside `.pmi-nav-menu`:

```html
<!-- DELETE THIS BLOCK — Contact has moved to the top bar -->
<li class="pmi-nav-item">
  <a href="/contact/" class="pmi-nav-link">Contact</a>
</li>
```

The `.pmi-nav-menu` must NOT contain any Contact link after this change.
Contact is accessible exclusively via the top bar (`pmi-top-bar-contact`).

> Also update `markActiveNavLink()` — it will still highlight `/contact/` correctly
> via the top bar link since the function targets `.pmi-submenu a` too, but does NOT
> need to target `.pmi-top-bar-contact`. The top bar contact link does not need
> an active state — it is always visible and accessible.

---

## Rules

- No `../` relative paths in `index.html` files — always `/` absolute paths
- No `!important` unless unavoidable specificity conflict
- No inline styles in production `index.html` files
- Never modify `routes.js`, `navigation.js`, or `content-pages.js`
- Files under `preview/` are exempt — self-contained with inline CSS/JS

---

## Final Validation Checklist

- [ ] `header-nav-preview.html` opens and shows all 3 header levels correctly
- [ ] Top bar shows: address + phone (left) | email + social + Portfolio + Contact + lang (right)
- [ ] Instagram icon (`fa-instagram`) renders correctly in top bar
- [ ] Contact link exists ONLY in `.pmi-top-bar-right` — NOT in `.pmi-nav-menu`
- [ ] Only `components/header.html` contains `<nav class="pmi-navigation">`
- [ ] Every `index.html` has `<div id="pmi-header-root"></div>`
- [ ] Every `index.html` uses `/css/` and `/js/` absolute paths
- [ ] `loadHeader()` exported from `header.js`, awaited in `main.js`
- [ ] `markActiveNavLink()` highlights correct item per page
- [ ] Nav bar is blue (#3a50d9) at page top; darker blue (#2e42c4) when scrolled
- [ ] Nav links show #99b0ee in both states; turn white on hover
- [ ] Submenu has white background, dark text, blue top border
- [ ] Submenu items slide right and turn blue on hover
- [ ] Dropdown arrow rotates 180° on hover
- [ ] Mobile: top bar hidden at < 768px, nav collapses to accordion
- [ ] `npm run build` completes with no errors
