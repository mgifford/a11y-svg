# A11y-SVG-Studio: Agent Instructions

## Core Mission
Maintain and evolve a browser-native SVG optimization tool that prioritizes WCAG 2.2 AA accessibility and dynamic theming (light/dark mode).

## Technical Guardrails
- Zero build step: All logic must run via ES Modules (ESM) and CDNs. Do not introduce Webpack, Vite, or end-user `npm install` requirements.
- License compliance: Every file must maintain the AGPL-3.0 header.
- A11y first: The UI must be keyboard-navigable and screen-reader friendly, using semantic HTML5 elements.
- SVG standards: Follow Carie Fisher's Accessible SVG patterns. Preserve `xmlns` namespaces for standalone SVG usage.
- Semantic integrity: Don't remove meaningful semantics; defer to the normative references below when deciding whether to strip or rewrite structure.
- Preserve metadata exactly as required by the normative accessibility spec; defer to automated helpers only when they satisfy those clauses.

## Normative References & Future Prompts
- **[ACCESSIBILITY.md](ACCESSIBILITY.md)** — project-wide accessibility commitment, testing requirements, and contributor guidelines.
- [SVG_ACCESSIBILITY_BEST_PRACTICES.md](SVG_ACCESSIBILITY_BEST_PRACTICES.md) — normative accessibility specification for authoring, optimization, linting, and the "Generate prompt to improve this image" workflow.
- [SVG_OPTIMIZATION_BEST_PRACTICES.md](SVG_OPTIMIZATION_BEST_PRACTICES.md) — normative optimization specification governing default transforms, optional compression, and edit-safe guarantees.

All three documents supply authoritative requirements. Treat them as source-of-truth for any feature, regression test, or AI-assist prompt. The future "Generate prompt to improve this image" flow MUST quote the relevant clauses from these references when proposing changes.

## Design Philosophy
- Utility: Optimization must not strip accessibility tags (`<title>`, `<desc>`, `aria-*`).
- Interoperability: Output SVGs should work inline, in `<img>` tags, and as CSS backgrounds where possible.
- Theming: Prefer `currentColor` and CSS media queries within the SVG structure to support system-level dark mode.

## Implementation Prompt
Act as a Senior Frontend Engineer and Web Accessibility Specialist. Create a single-file web application called A11y-SVG-Studio designed to run on GitHub Pages (Vanilla JS/HTML/CSS or Preact via ESM) under the AGPL-3.0 license.

The tool must transform raw SVGs into WCAG 2.2 AA-compliant assets that are performance-optimized and theme-aware.

## Core Functional Requirements
- License: Include the AGPL-3.0 license header in the source.
- SVGO integration: Use a browser-compatible version of SVGO (via `esm.sh`) to minify SVGs without stripping accessibility attributes (e.g., `<title>`, `<desc>`, `aria-label`).

- Accessibility wizard (Carie Fisher patterns):
	- Force a choice: Decorative (apply `aria-hidden`/`role="presentation"`), Informational (require `<title>`/`<desc>` with unique linked IDs), or Interactive (manage focus and roles).
	- Automatically generate unique, collision-resistant IDs for all ARIA-linked elements.

- Advanced theming (light/dark mode):
	- `currentColor`: Toggle to replace hardcoded colors with `currentColor`.
	- Media query injection: Inject a `<style>` block inside the SVG using `@media (prefers-color-scheme: dark)` to allow user-defined color overrides.
	- CSS variables: Map unique hex codes to CSS variables for external styling.

- Visual contrast engine:
	- Parse and list all unique `fill`/`stroke` colors.
	- Provide a color picker for adjustments.
	- Real-time WCAG 2.2 contrast checker: Calculate the ratio between SVG elements and a configurable background color.
	- Apply APCA checks only to text per [SVG_ACCESSIBILITY_BEST_PRACTICES.md](SVG_ACCESSIBILITY_BEST_PRACTICES.md) to avoid false positives on purely decorative fills.

- UI/UX:
	- Benchmark-level accessibility: semantic HTML, high-contrast focus rings, and ARIA live regions for status changes.
	- Split-view preview: Show the SVG on light and dark backgrounds simultaneously to test theme-awareness.

- Output:
	- Provide a single Copy button for the finalized, accessible, and minified SVG code.

## QA & Tooling Expectations

### Test-Driven Architecture
This project follows a **test-driven development** approach to prevent regressions. All code changes MUST pass the test suite before being committed or deployed.

**Test Suite Structure:**
- `tests/regression.test.js` — Prevents specific bugs that previously broke the application
- `tests/features.test.js` — Validates critical user workflows and integrations
- `tests/ai-draft.test.js` — Optional AI drafts, with a stand-in for the browser's model
- `tests/ui.test.js` — DOM structure and JSDOM validation
- `tests/check-syntax.js` — Quick diagnostic utility for syntax/structure verification
- See [tests/README.md](tests/README.md) for comprehensive test documentation

**Required Before Every Commit:**
```bash
npm test  # Every test must pass
```

**Test Coverage Areas:**
1. **Hook scoping** — Ensures React/Preact hooks remain inside component boundaries
2. **Constant definitions** — Validates required constants exist (BEAUTIFIED_DISPLAY_SUFFIX, etc.)
3. **Function scope** — Prevents functions like `computeCaretPosition` from being nested incorrectly
4. **Preview rendering** — Ensures key props force re-renders on content changes
5. **Dual-mode color handling** — Validates dark mode (`data-dark-*`) attribute preservation
6. **Syntax integrity** — Catches structural corruption (missing braces, incomplete functions)
7. **Event flow** — Validates commitBeautifiedChange → buildLightDarkPreview → preview update

**Development Cycle:**
1. Make changes to `app.js`, `styles.css`, or `index.html`
2. Run `npm test` — if any test fails, fix before proceeding
3. Test manually in browser at http://localhost:8008
4. Run `npm run qa` for full accessibility validation
5. Commit only when all tests pass

**QA Scripts:**
- `npm test` — Runs all test suites (regression, features, UI)
- `npm run test:regression` — Quick smoke test for known issues
- `npm run test:features` — Validates feature integrations
- `npm run test:jsdom` — DOM structure validation
- `npm run svgo` — Optimize SVGs with accessibility preservation
- `npm run svg:lint` — Lint SVG assets
- `npm run axe` — WCAG 2.2 Level AA automated accessibility testing of the running app, in light mode, dark mode and at 320px wide
- `npm run pa11y` — The same screens with Pa11y, which finds different problems
- `npm run qa` — Full suite: tests + linting + accessibility

### Legacy QA Documentation
- Keep the no-build GitHub Pages runtime, but maintainers may run local CLI helpers to vet incoming assets.
- Ensure SVG assets committed to `svg/` pass these scripts; treat failures as blockers before shipping UI changes.
- When documenting new features, mention which test or QA script protects that surface.
- All contrast calculation logic must be validated by the test suite.
- Linting checklist (derive from the normative specs above and keep tooling in sync):
	1. Accessible naming: `role="img"`, `aria-labelledby`, `<title>`, `<desc>` as per [SVG_ACCESSIBILITY_BEST_PRACTICES.md](SVG_ACCESSIBILITY_BEST_PRACTICES.md#1.-accessible-naming).
	2. Structural integrity: IDs, namespaces, and semantics preserved; reject any SVGO change that violates Sections 2 and 4 of [SVG_OPTIMIZATION_BEST_PRACTICES.md](SVG_OPTIMIZATION_BEST_PRACTICES.md).
	3. Theming guarantees: `currentColor` usage, dark-mode overrides, and forced-colors resilience validated against the accessibility spec.
	4. Contrast verification: WCAG AA/AAA thresholds for both light and dark backgrounds plus APCA thresholds for text.
	5. Post-optimization verification: Run the Section 7 checklist from [SVG_OPTIMIZATION_BEST_PRACTICES.md](SVG_OPTIMIZATION_BEST_PRACTICES.md#7.-verification-checklist) before accepting output.

## File Organization Rules
- Core application: `index.html`, `app.js`, `styles.css` form the single-page application
- Optional AI drafts: `ai-draft.js` (model and prompt) and `ai-draft-panel.js` (interface). They must only run after a click, stay on the device, and never change the SVG until the user accepts a draft
- Configuration: `svgo.config.mjs` must preserve accessibility attributes (`<title>`, `<desc>`, `aria-*`, `role`, `viewBox`, IDs)
- Test assets: Sample SVGs go in `svg/` with metadata tracked in `svg/manifest.json`
- Scripts: Utility scripts (remote SVG collection, manifest updates) belong in `scripts/`
- Tests: All test files belong in `tests/` directory
- Every JavaScript/HTML file must include the AGPL-3.0 license header

## Documentation Expectations
- Keep README.md aligned with these guardrails: zero-build runtime, AGPL-3.0 headers, and the current QA pipeline (`npm test`, `npm run qa` for accessibility + linting).
- Reference [SVG_ACCESSIBILITY_BEST_PRACTICES.md](SVG_ACCESSIBILITY_BEST_PRACTICES.md) and [SVG_OPTIMIZATION_BEST_PRACTICES.md](SVG_OPTIMIZATION_BEST_PRACTICES.md) when documenting features or prompting AI-assisted changes.
- Note any new QA coverage (tests or scripts) in README.md so maintainers understand which checks protect a change.
- **AI Disclosure**: Whenever an AI agent contributes to this project, it MUST update the `## 🤖 AI Disclosure` section of README.md to accurately reflect which LLM(s) were involved, how they were used (development, CI/CD, runtime), and whether any browser-based AI is enabled. Only disclose tools that were genuinely used — do not fabricate or omit entries.

## SVGO Profiles Linked To Normative Specs
- `accessible-default` (implemented in [svgo.config.mjs](svgo.config.mjs)) maps to Sections 2 and 4 of [SVG_OPTIMIZATION_BEST_PRACTICES.md](SVG_OPTIMIZATION_BEST_PRACTICES.md). Keep `collapseGroups` and `mergePaths` disabled and numeric precision at 3 decimals to stay edit-safe.
- `production-opt-in` (future profile) aligns with Section 3 of [SVG_OPTIMIZATION_BEST_PRACTICES.md](SVG_OPTIMIZATION_BEST_PRACTICES.md#3.-conditional-optimizations-opt-in). Enable `collapseGroups` and `mergePaths` only when the verification checklist passes and the asset is locked for downstream editing.
- Both profiles MUST refuse to remove `<title>`, `<desc>`, `viewBox`, or IDs; if SVGO introduces new plugins, reconcile them against Sections 4 and 5 before adoption.

## Development Workflow

**Test-First Approach:**
1. Before making changes, run `npm test` to establish baseline
2. Make changes to `app.js`, `styles.css`, or `index.html`
3. Run `npm test` after each significant change
4. If tests fail, fix code or update tests (with clear justification)
5. Test manually in browser at http://localhost:8008
6. Run `npm run qa` for full accessibility validation
7. Commit only when all tests pass

**When Tests Fail:**
- Check [tests/README.md](tests/README.md) for failure explanations
- Use `node tests/check-syntax.js` for quick diagnostics
- Each test documents the specific bug it prevents
- If legitimate change requires test updates, document why in commit message

## Lessons Learned

**Checks**
- A passing check proves nothing until you have seen it fail. The axe and Pa11y checks once passed without testing the app. After changing a check, break something on purpose and confirm that it is caught.
- Most tests in `tests/features.test.js` search the source code for text. They do not show that a feature works, so also try it in a browser.
- Automated checks do not replace testing with a keyboard, a screen reader and 400% zoom. Say which of these you did, and do not claim the others.
- Don't write the number of tests in the documentation. It is soon wrong.

**Interface**
- Show results and errors as visible text near the control, as well as in the live region. A live region alone tells sighted users nothing, and in small windows the preview is far below the controls.
- Test at 320px wide, which matches 400% zoom on a 1280px wide window, in light and dark mode.
- Don't pass a function with optional parameters straight to `onClick`. It receives the click event as its first argument.

**SVG titles**
- When another SVG is loaded, clear everything that came from the previous one. Titles from an earlier image have ended up in exported files.
- An existing `aria-label` is an accessible name. Keep it as the title, and never export an empty `<title>`.

**Optional AI**
- The tests use a stand-in for the browser's model. They show that the interface works, not that the drafts are good.

**Pull requests**
- Look at the check results before describing them in a pull request.
- Branches are deleted after merging, so point testers to `main` or the live site once a change is merged.

## Code Style Guidelines
- Use ES modules with CDN imports (no bundler)
- Prefer functional components (Preact hooks)
- Use semantic HTML5 elements
- Include ARIA labels and live regions for dynamic content
- Comment complex contrast calculations with WCAG references
- Keep functions focused and testable outside the browser (see `tests/contrast.test.js`)