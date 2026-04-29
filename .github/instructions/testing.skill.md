---
description: >
  Skill for adding, running, and maintaining automated tests in the PMI static site project. Activates when test files, test frameworks, or test-related commands are present or requested.
applyTo:
  - "**/*.test.js"
  - "**/*.spec.js"
  - "**/tests/**"
  - "package.json"
---

# Skill: PMI Automated Testing

## When to Activate
- When user asks to add, run, or fix automated tests
- When a test framework (e.g., Jest, Vitest, Playwright) is present or requested
- When test files or test folders are detected

## Testing Conventions
- Place all test files in a `tests/` folder or use `.test.js`/`.spec.js` suffix
- Use absolute imports/paths for modules under test
- Prefer lightweight, framework-agnostic tools (Jest, Vitest, Playwright)
- Do not test header/footer markup directly—test dynamic loading and DOM presence
- Use BEM selectors (`.pmi-*`) for UI queries
- Keep tests fast, isolated, and easy to run with `npm test` or `npm run test`

## Example Test File Structure
```
tests/
  header.test.js
  navigation.test.js
  ...
```

## Example Test (Jest + jsdom)
```js
describe('Header', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="pmi-header-root"></div>';
  });

  it('loads the header component', async () => {
    await loadHeader();
    expect(document.querySelector('.pmi-header')).toBeTruthy();
  });
});
```

## Required Scripts
- Add to `package.json`:
  - `"test": "jest"` (or appropriate runner)

## Related Files
- [AGENTS.md](../../AGENTS.md)
- [.github/copilot-instructions.md](../copilot-instructions.md)

## Example Usage
- "Add a test for header dynamic loading"
- "Set up Playwright for end-to-end tests"
- "Write a test to check nav highlighting"
