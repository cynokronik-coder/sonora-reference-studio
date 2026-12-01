# Waza UI and check resource review

Date: 2026-11-30
Resource 11: `tw93/Waza`
License: MIT (root `LICENSE` inspected).
Exact skills and references loaded:
- `skills/ui/SKILL.md`
- `skills/ui/references/mode-screenshot-iteration.md`
- `skills/ui/references/design-reference.md`
- `skills/ui/references/design-data-viz.md` (Dashboard-specific)
- `skills/check/SKILL.md` (quick diff-review and verification gates)

No Waza installer or additional skill pack was installed.

## Screenshot evidence inspected

Reused Playwright artifact `14944997220`, run `45443330839`, captured at transformation commit `e84978e80da7c97d8d131b782e800f1b3d244ba1`:
- Dashboard desktop screenshot (1440px).
- Mastering desktop screenshot (1440px).
- Existing Projects empty-state mobile/tablet screenshots and Landing captures from the same artifact.

This is existing CI evidence, not a new screenshot of the current commit. The Dashboard screenshot showed the project-dependent primary links dimmed on a no-project state, but neither a tooltip nor accessible label explained the missing prerequisite. The Mastering screenshot also confirmed the preset metadata that Resource 8 had subsequently increased to 11px; that screenshot predates the Resource 8 fix.

## Repair contract

- Target: disabled project-dependent destinations in the global primary navigation and the More menu.
- Preserve: disabled state, navigation routing, menu keyboard behavior, order, spacing, project gating and all audio/workspace behavior.
- Evidence: dashboard screenshot showing no-project first-run state; Sonora MASTER rule that disabled destinations explain their prerequisite.
- Minimal repair: preserve native disabled buttons, add a pointer title and explicit accessible name that says "open a project first".

## Implementation

- `src/ui/TopNavigation.tsx`: both primary and secondary map-rendered destinations now expose `title="Open a project first"` and an accessible name such as `Studio, open a project first` whenever their project prerequisite disables them. Enabled destinations retain their existing content-derived accessible names.
- `scripts/browser-smoke.mjs`: added assertions for one disabled primary destination (Studio) and one disabled More-menu destination (Preset Library), checking both tooltip title and accessible name.

Commits:
- `e057b1eb3347a521bcfa43ec9bedcc94c72c5f37` — navigation explanation.
- `53131bd8e09ef5656d35ecbedd2455296cd65075` — browser assertions.

## Review and validation status

- Scope: on target; exactly two files changed, no dependency, config, route, state or audio changes.
- Sibling sweep: both shared map renderers (`PRIMARY_LINKS` and `SECONDARY_LINKS`) receive the same conditional explanation. All entries in those maps inherit the correction.
- Diff readback: the fetched GitHub diffs match the stated repair contract. No obvious unrelated change or generated file.
- No local shell session was available, so the checks were verified from GitHub Actions rather than by running npm commands locally.
- Sonora CI passed on current branch head `56e96176dcba7bbfbe1cd0d3f5acf6bab952c30d` (run `46478404703`). The quality job completed dependency installation, API syntax validation, `npm test` (43 test files / 376 tests passed), and `npm run build` (TypeScript plus Vite production build).
- Browser smoke passed on the same branch head (run `46478404589`). The actual log says `Sonora browser smoke checks passed`; the script at that commit contains assertions for the disabled Studio primary-navigation link and Preset Library More-menu link, checking both the title and accessible name.
- Downloaded artifact `15406538143` and inspected `artifacts/browser/dashboard-desktop.png` (1440×1000) in the no-project state. The visual capture is coherent; the non-visual prerequisite details are verified by the passing Playwright assertions.
- Several older browser-smoke runs in the rapid push sequence were cancelled by the workflow's configured `concurrency.cancel-in-progress: true`. These were superseded runs, not test failures. The final branch-head run completed successfully. Non-blocking Node/punycode deprecation warnings appeared in the logs; they did not fail either job.

**Status: Resource 11 complete. The targeted navigation fix, regression assertions, CI/unit tests, TypeScript/Vite build, Playwright browser smoke and post-fix Dashboard screenshot review are complete on the current transformation branch. No merge or deployment was performed.**
