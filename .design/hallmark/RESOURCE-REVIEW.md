# Resource 13 — Hallmark visual and UX polish

Date: 2026-11-30  
Repository: [Nutlope/hallmark](https://github.com/Nutlope/hallmark)  
Version: 2.0.0  
License: MIT (root `LICENSE` inspected).  
Exact upstream material read:
- `skills/hallmark/SKILL.md`
- `references/flow.md` (app screens and existing-page polish)
- `references/redesign.md`
- `references/craft.md`
- `references/gates.md`
- `references/interaction-and-states.md`
- `references/dark-mode.md`
- `references/data-viz.md`
- `scripts/sloplint.mjs` and `scripts/sloplint-render.mjs` were inspected to understand the linter and its renderer.

## Scope and compatibility

Sonora's authoritative system remains `design-system/sonora/MASTER.md`. This is an existing product with a deliberately dark, violet studio identity, working audio workflows and current shared React/Tailwind primitives. Hallmark's app-screen guidance says to keep the existing shell, focus on content density and states, and avoid applying marketing hero/fold rules to authenticated tools. For the existing public Landing page, the polish was limited to material/typographic clarity; no sections, routes, claims or conversion actions were invented or removed.

No Hallmark theme, token set, library, CLI, fonts, photos, dependency or component framework was installed. No file or route was deleted. No DSP, audio engine, project model, processing parameter, export or billing behavior changed.

## Applied changes

### Dashboard — `src/screens/Dashboard.tsx`

- Removed repetitive tracked-cap eyebrow labels above headings and decorative 01–04 step numbers.
- Changed all-caps “NEXT STEP” into readable sentence case and removed arrows appended to action text.
- Removed the icon-tile treatment from the workspace destinations; kept the existing icon and action in one clean row.
- Replaced middle-dot metadata with separately labelled “Edited” and “tracks” values.
- Added explicit “Open a project first” guidance for disabled guided matching, placed below the action row.
- Exposed the visible milestone indicator as a semantic `progressbar` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and a human-readable `aria-valuetext`.
- Raised milestone labels to 11px and a clearer token colour.

### Projects — `src/screens/Projects.tsx`

- Changed the no-matching-projects action from “Create project” to “Clear search”, because creating another project does not solve an empty filtered result.
- Made row metadata sentence case, legible at 12px and separated into Edited date and track count.
- Removed the repeated Workspace eyebrow above the Projects heading.

### Public Landing — `src/screens/Landing.tsx`

- Removed repeated eyebrow labels so section headings carry the information directly.
- Removed arrow glyphs glued to action labels, numbered decorative feature tiles and extra number labels from the workflow; the workflow is now an ordered list.
- Changed miniature all-caps/mono preview labels to readable sentence case and raised their size/contrast.
- Kept the illustrative reference-analysis UI clearly labelled “Illustrative view” and kept all existing product claims, plan/pricing text, feature descriptions, FAQ answers and actions unchanged.
- Reduced decorative card movement and removed unnecessary label/icon ornament while retaining the existing layout and Sonora accent.

### Regression coverage — `scripts/browser-smoke.mjs`

- Asserts the Landing page does not reintroduce the old tracked-cap eyebrow or “SESSION OVERVIEW” label.
- Asserts the Dashboard progressbar exposes correct min/max/current/value text in the empty-project state.
- Exercises the Projects no-results path, presses Clear search, and confirms the project row returns.
- Retains the existing keyboard, touch, menu, reduced-motion and responsive-overflow checks.

## Visual evidence and validation

Final code commit: `64236bca48d2d9e48a6c0d6c06774e2c78aa13c2`  
Previous implementation commit: `d8737150dfa71c2f7afc138e58687804bf3e2ce4`

- **Sonora CI:** run `46487561102` — PASS. 43 test files, 376 tests; TypeScript compilation and Vite production build passed (111 modules transformed).
- **Playwright Chromium browser smoke:** run `46487561052` — PASS. Includes Landing label assertions, Dashboard progressbar semantics, 1440/768/390 Dashboard touch/overflow checks and the Projects empty-search recovery path.
- **Screenshot artifact:** `15409349468` — downloaded and inspected. Dashboard captures: 1440×1000, 768×1024 and 390×844. Landing desktop, Projects desktop and the existing Projects responsive/tour screenshots are included. Landing and Dashboard show no horizontal overflow in the automated checks.
- The first Playwright attempt failed on a strict locator because “Untitled project” was present in both the application shell and the project list; the UI behavior was already correct. The selector was scoped to `main`, and the final full browser run passed.

## Explicit limitations

- Hallmark's own `sloplint.mjs --render` adapter was **not run**. Its render adapter depends on `puppeteer-core`, which is not part of Sonora's dependencies. No extra dependency was added solely to run a second browser stack. The repository's existing Playwright/Chromium run was used for actual browser rendering and regression verification instead. Therefore this is a Hallmark-guided polish with Playwright evidence, not a claimed clean Hallmark sloplint verdict.
- No connected interactive browser extension/tab or branch-specific Render preview was available. This is GitHub Actions Chromium evidence, not live Render verification.
- No independent visual/UX sub-agent review was available; screenshots were self-reviewed.
- The tablet header still feels tight around the More/toolbar cluster at 768px; this appears in the existing navigation shell and is logged as a separate follow-up rather than restructuring navigation inside this polish.

No merge into `main`, no Render setting change and no deployment.
