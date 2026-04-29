---
description: >
  Skill for creating new pages in the PMI static site. Ensures correct shell, header/footer loading, and project conventions.
applyTo:
  - "**/*.html"
---

# Skill: PMI Page Creation

## When to Activate
- When asked to create a new page or section
- When scaffolding new content areas

## Page Shell Template
Use this structure for every new page:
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

## Required Steps
1. Place new page in the correct directory (e.g., `pages/section/`)
2. Use the shell above, updating `<title>` and content as needed
3. Do not hardcode nav or header/footer markup—header loads dynamically
4. Use absolute paths for all CSS/JS includes
5. Add content inside `<main class="pmi-page-content">`

## Related Files
- [AGENTS.md](../../AGENTS.md)
- [.github/copilot-instructions.md](../copilot-instructions.md)
- [components/header.html](../../components/header.html)

## Example Usage
- "Create a new page for /services/consulting/"
- "Scaffold a landing page for a new sector"
- "Add a blank page for future content"
