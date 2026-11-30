# Resource 12 — Oil UI visual direction and screenshot iteration

Date: 2026-11-30  
Repository: [oil-oil/oil-ui](https://github.com/oil-oil/oil-ui)  
Upstream version: 0.34.10  
License: MIT (root `LICENSE` inspected).  
Exact instructions read: root `SKILL.md`, `references/light-path.md`, and `references/visual-language.md`.  
Compatibility check: no `oil-ui-pro` installation or bundled skill directory exists in Sonora. No upstream scripts, packages, fonts, media or dependencies were installed.

## Six-line design brief

1. **User and task:** independent artists open the Dashboard on desktop to resume a project or begin an import; on mobile they need the same first action without horizontal scrolling.
2. **Main focus and action:** the Dashboard should lead with the real project/workflow state; Import is primary, Create blank project is secondary, and Continue session appears only when a project is open.
3. **Baseline and deviation:** retain the familiar app-home pattern of a compact title/action row followed by recent work and workflow guidance; remove the promotional hero because Sonora is already inside the production app, not on its public landing page.
4. **Direction:** focused studio home — calm, precise and content-first, with the next useful action visible before secondary guidance.
5. **Typography, colour and visual:** keep Inter and JetBrains Mono plus existing Sonora dark/violet tokens; use one consistent neutral surface for workspace cards. The static decorative spectrum is removed because it is not measured from the current project and does not help the next task.
6. **Motion and states:** preserve shared button feedback and reduced-motion behavior; avoid card lift/layout movement. Keep empty-project and active-project header states, with Import/Create and conditional Continue session as their real actions.

## Baseline evidence

Inspected the Playwright Chromium artifact captured from the transformation branch (run `46478404589`, artifact `15406538143`), including:
- Dashboard desktop at 1440×1000.
- Studio empty-project and track-settings states.
- Reference Match.
- Mastering.
- Export.
- Landing and Projects responsive captures.

The Dashboard's original hero occupied most of the first useful viewport with a promotional headline, a static 53-bar spectrum, and three decorative mini-cards. The workflow cards and recent project/workspace content were consequently pushed down. The three workspace cards also used separate cyan/lime/violet gradients despite sharing the same interaction role.

The active product source of truth is `design-system/sonora/MASTER.md`: focused professional workstation, clear next step, restrained violet, readable supporting text, and no fabricated measurements. No conflicting `DESIGN.md` or agent design instruction file was found.

## Applied direction

- Replaced the large Dashboard promotional hero with a compact `Workspace / Your studio` header and the real Import, Create and conditional Continue actions.
- Removed the static decorative spectrum visual from the in-app Dashboard; the real analysis and measurement views remain unchanged.
- Changed workflow copy to identify the actual sequence from first upload to final export.
- Raised workflow and workspace descriptions from 12/11px to 13/12px for a more readable dashboard.
- Unified the three workspace cards on one Sonora surface and one violet icon accent; removed decorative per-card gradients and lift motion.
- Preserved the workflow step content, project summary, workspace destinations, recent projects/exports, beginner help, store interactions, audio processing and all audio parameters.
- Extended the existing Playwright smoke script to assert the Dashboard hierarchy and import touch target and capture 1440px, 768px and 390px screenshots.

## Files

- `src/screens/Dashboard.tsx`
- `scripts/browser-smoke.mjs`

No new dependency, design framework, font, asset or runtime package. No audio/DSP, project data, export or billing changes.

## Validation

**Resource 12 complete on final branch head `283afdedacd701d627d384cc6a12b29b104ce86c`.**

- CI run `46483953072`: PASS. `npm test` reported 43 test files / 376 tests passing; `npm run build` completed TypeScript compilation and Vite production build.
- Playwright browser smoke run `46483952929`: PASS, including the Dashboard title/workflow assertions, removal of the static `Spectral signature` graphic, primary Import target ≥44px, workflow heading placement in the first desktop viewport, no horizontal overflow at 768px and 390px, and Import CTA remaining within both responsive viewports and ≥44px high.
- Downloaded and inspected artifact `15409666105`: `dashboard-desktop.png` (1440×1000), `dashboard-tablet-768.png` (768×1024), and `dashboard-mobile-390.png` (390×844). The screenshots show the resting state without test-induced focus outlines; the Dashboard's primary actions and first workflow step remain visible without horizontal overflow.
- Source cleanup commit `283afde` removed the now-unused `MiniSpectrum` component and cleared keyboard focus before responsive screenshots; it does not change application behavior.

The connected browser extension was unavailable, so evidence comes from the existing Playwright/Chromium GitHub Actions runner. No branch-specific Render preview was available; live Render QA remains outstanding. An independent visual/UX sub-agent was unavailable; screenshots were self-reviewed. No source package, audio/DSP, project data, export or billing changes beyond the Dashboard presentation described above; no merge or deployment.
