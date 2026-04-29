# PMI Investment - Agent Instructions

This file helps AI coding agents understand the project structure, conventions, and workflows for the PMI Investment static website.

## Project Overview

- **Type**: Static website with modular HTML components
- **Stack**: Vanilla HTML, CSS (with CSS variables), ES6 JavaScript
- **No frameworks**: Pure HTML/CSS/JS - no React, Vue, or Angular
- **Development**: `npm run dev` starts live-server on `index.html`
- **Project Root**: `D:\pmi project\test` (current workspace)

## Key Conventions

### Component Architecture
- **Single-source navigation**: All navigation markup lives in [components/header.html](components/header.html)
- **Dynamic loading**: Pages load header via `loadHeader()` function
- **No hardcoded nav**: Never put `<nav class="pmi-navigation">` in page files
- **Footer component**: [components/footer.html](components/footer.html) is included statically

### CSS/JS Patterns
- **BEM-style naming**: All classes prefixed with `pmi-` (e.g., `pmi-nav-link`, `pmi-top-bar`)
- **CSS variables**: Theme colors defined in CSS variables for consistency
- **Absolute paths only**: Use `/css/`, `/js/` paths - never `../` relative paths
- **Font Awesome 4.x**: Loaded via CDN in HTML head

### Page Structure
Every `index.html` must include:
```html
<!-- In <head> -->
<link rel="stylesheet" href="/css/header.css" />
<link rel="stylesheet" href="/css/main.css" />
<link rel="stylesheet" href="https://maxcdn.bootstrapcdn.com/font-awesome/4.7.0/css/font-awesome.min.css" />
<link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

<!-- First child in <body> -->
<div id="pmi-header-root"></div>

<!-- Before </body> -->
<script type="module" src="/js/main.js"></script>
```

## Development Workflow

### Adding New Pages
1. Create new `index.html` following the [page shell template](.github/copilot-instructions.md#change-6--shell-for-all-future-new-pages)
2. Add content inside `<main class="pmi-page-content">`
3. The header will automatically load via JavaScript

### Updating Navigation
1. Edit only [components/header.html](components/header.html)
2. All pages will automatically reflect changes
3. **Contact link**: Only in top bar (`.pmi-top-bar-contact`), never in main nav

### Styling Changes
1. Edit [assets/](assets/) CSS files
2. Use CSS variables for theme colors
3. Follow BEM naming convention with `pmi-` prefix

## Important Rules

1. **No relative paths** in HTML files - always use `/` absolute paths
2. **No framework dependencies** - keep it vanilla
3. **Contact in top bar only** - not in main navigation menu
4. **Social links disabled** until real URLs available (use `disabled` attribute)
5. **Mobile responsive**: Top bar hidden on mobile, nav collapses to accordion

## Build & Deployment

- **Development**: `npm run dev` starts live-server
- **No build step**: Static files ready for deployment
- **Testing**: No automated tests defined yet

## Related Documentation

- [.github/copilot-instructions.md](.github/copilot-instructions.md) - Detailed header propagation guide
- [.github/instructions/frontend-design.instructions.md](.github/instructions/frontend-design.instructions.md) - Design guidelines for frontend work
- [.github/instructions/README.md](.github/instructions/README.md) - Instructions system overview

## Common Tasks for Agents

### When asked to create a new page:
1. Use the page shell template
2. Place in appropriate directory under `pages/` or root sections
3. Ensure header/footer loading is correct

### When asked to modify navigation:
1. Edit only `components/header.html`
2. Update submenu structure as needed
3. Verify active link highlighting works

### When asked to style components:
1. Use existing CSS variables
2. Follow BEM naming with `pmi-` prefix
3. Test responsive behavior (mobile/desktop)

### When asked to fix header issues:
1. Check `loadHeader()` function in `js/header.js`
2. Verify `#pmi-header-root` exists in page
3. Confirm CSS/JS paths are absolute (`/` not `../`)