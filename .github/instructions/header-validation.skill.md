---
description: >
  Skill for validating the PMI header component across all pages. Ensures every index.html uses the dynamic header, correct structure, and conventions.
applyTo:
  - "**/*.html"
---

# Skill: PMI Header Validation

## When to Activate
- When asked to audit, validate, or fix header/nav across pages
- When adding or reviewing new pages

## Validation Checklist
- Every `index.html` includes `<div id="pmi-header-root"></div>` as the first child in `<body>`
- No hardcoded `<nav class="pmi-navigation">` in any page file (only in `components/header.html`)
- All CSS/JS links use absolute paths (`/css/`, `/js/`), never `../`
- Required CSS/JS includes in `<head>` and before `</body>`:
  - `/css/header.css`, `/css/main.css`
  - Font Awesome 4.x CDN
  - Google Fonts Open Sans CDN
  - `<script type="module" src="/js/main.js"></script>`
- Contact link appears only in the top bar, not in main nav
- Social links are disabled unless real URLs are provided
- Mobile: top bar hidden, nav collapses to accordion

## How to Fix
- Insert or correct the header root div and script includes as needed
- Remove any hardcoded nav markup from page files
- Update asset paths to be absolute
- If header is missing or broken, check `loadHeader()` in `assets/header.js`

## Related Files
- [components/header.html](../../components/header.html)
- [assets/](../../assets/)
- [AGENTS.md](../../AGENTS.md)
- [.github/copilot-instructions.md](../copilot-instructions.md)

## Example Usage
- "Audit all pages for header compliance"
- "Fix header loading on new page"
- "Remove hardcoded nav from old pages"
