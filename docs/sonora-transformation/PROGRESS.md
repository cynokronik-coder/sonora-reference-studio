# Sonora transformation progress

Last updated: 2026-11-30

## Current state

- [x] Phase 0: repository and project baseline inspected.
- [ ] Phase 1: live application baseline and browser access. **Partially advanced:** the project-local Playwright CI runner now starts Sonora, checks real interactions, and captures screenshots. Feature-scoped browser validation is working; no connected interactive browser tab or branch-specific Render preview is available in this chat.
- [x] Phase 2: all 19 recursive GitHub repository trees enumerated; file/skill/command/script counts recorded; Sonora-relevant resources inspected.
- [x] Phase 3: implementation sequence, dependencies, and validation gates documented.
- [ ] Phase 4: sequential implementation. **In progress:** implemented and tested first-project flow, responsive landing navigation, shared touch targets, Studio/workspace navigation, Dashboard hierarchy and accessible progress, and Projects empty-search recovery. Continue the screen audits in resource order.

Latest branch-head validation (2026-11-30, commit `64236bca48d2d9e48a6c0d6c06774e2c78aa13c2`): Sonora CI PASS (run `46487561102`; `npm test`: 43 files / 376 tests passed; TypeScript + Vite production build passed, 111 modules transformed). Browser smoke PASS (run `46487561052`), including Landing label checks, Dashboard progressbar semantics, responsive overflow/touch targets, and Projects clear-search recovery. Screenshot artifact `15409349468` was downloaded and inspected: Landing desktop; Dashboard desktop/tablet/mobile; Projects desktop. Resource 11 evidence remains in artifact `15406538143`.
- [ ] Phase 5: final design polish. **Partially advanced:** Projects onboarding at 375/768/1280px; Landing responsive captures at 1440/1280/768/390/360px; Dashboard at 1440/768/390px. Landing, Dashboard and Projects now have Hallmark hierarchy/legibility/state refinements. Studio, Reference Match, Mastering/Export deeper responsive reviews and live-Render review remain outstanding.
- [ ] Phase 6: full browser QA and regression. **Partially advanced:** feature-scoped Playwright checks pass on branch head `64236bc`; Landing, Dashboard and Projects evidence has been inspected. Full product/Render-preview QA still requires a branch-specific preview or connected interactive browser access.
- [ ] Phase 7: final report. Not ready.

## Current branch

`work/sonora-19-repository-transformation`

Created from `main@44700bbb30ac1bba03140cdd656acf83c8e5a42b`.

Latest known transformation commits:
- `e84978e80da7c97d8d131b782e800f1b3d244ba1` — improve onboarding dismissal-control contrast; final CI/Playwright pass.
- `cf6584b5a8b78915f4f66f50de142d3696fb9931` — position tour tooltip using measured dialog height.
- `221527b0a2d5c7ee04dc208efc8a13e5192d743f` — hide redundant search/New project actions when Projects is empty.
- `057ccb6378e1f52fe999218cf0b0aa6f78e01d90` — responsive screenshot and empty-state regression coverage.
- `b6ba649f6f05b33e0001e460ae54d67bee864661` — preserve focus when launching the tour from mobile More.
- `c2a44cd339c1568fef3281c37f691956404f99bb` — move the mobile tour entry into More navigation.
- `2a276fb2182380037ab0d3ebed1903e96a55a032` — responsive Projects onboarding screenshot matrix and design brief.
- `2807ada7264df1e9a8f230d1e3862d7589887716` — first-run Projects tour adapts to whether any project exists.
- `590c8dab1abfa135037b7685d52aabe5dcfc9478` — spotlight the import/blank-project actions in the empty state.
- `ccb85444c63dff7a52f349c2d89e2f7dce1960a1` — Playwright coverage for the first-run tour and touch target.
- `fa7a5e6f5ec0931581afa127fb23f0bd9fb13fde` — normalize the tour progress assertion; final browser smoke passes.
- `322b1b97b16ef4182f139e86861886bc1102363a` — renderer allocation reduction.
- `d19337d5966af99e84bcaa96bdfcbb475c505e99` — bus processor automation regression test.
- `03105b2312388d4534ed0256a1fc1ff4e68727dd` — truthfully label static dashboard spectrum.
- `f2699612e0699fafd89def599fdee1d5c5c1fcab` — accessible toast status and dismiss name.
- `4f7c24fa451e351d6694721b8b35cfab3756aec6` — Dashboard shared SVG icons.
- `33b09aa0d2e4d785a4df5c92f322734da9b182dc` — remove unused route glyph metadata.
- `e3d44ddbaf6810ae520dc8819b7c4af458539265` — focus the Dashboard on real studio work using the Oil UI direction.
- `283afdedacd701d627d384cc6a12b29b104ce86c` — remove the unused spectrum component and capture clean full-page Dashboard responsive evidence.
- `e057b1eb3347a521bcfa43ec9bedcc94c72c5f37` — explain the project prerequisite on disabled workspace navigation.
- `53131bd8e09ef5656d35ecbedd2455296cd65075` — assert the primary and More-menu prerequisite labels in browser smoke.
- `56e96176dcba7bbfbe1cd0d3f5acf6bab952c30d` — Resource 11 validation checkpoint; current branch-head CI and browser smoke passed.

## Implemented and validated

- Shared Button motion transitions only colour/background/border/transform, with press feedback centralized in CSS.
- More menu supports initial focus, Arrow Up/Down, Home/End, Escape and focus return, ARIA current destination and radio semantics for interface mode.
- Landing and Dashboard feature cards reuse the existing typed SVG icon system.
- Dashboard sample spectrum uses an honest preview label.
- Toast status is announced politely to assistive technology; dismiss control has an accessible name.
- Route-validation metadata no longer contains unused glyph/label presentation data.
- Renderer reduces avoidable per-block allocations by reusing automation parameter/value scratch and channel-peak objects, eliminating a temporary bus-as-track object and per-block audible callback.
- Added bus Dynamic EQ automation regression coverage.
- Applied Owl-Listener `onboarding-design` to the Projects first-run tour: one first-value step for empty accounts, a spotlight on Import/Create actions, and the existing management tour for returning users. Playwright verifies the step count, spotlight target, and successful finish.
- Applied Julian Oczkowski `design-review` to Projects onboarding. Fixed mobile tooltip overlap using measured height, moved the mobile tour entry into More with focus restoration, removed redundant empty-state search/create controls, and improved Close/Skip targets and contrast. Captured and inspected six screenshots at 375/768/1280px.

CI:
- Renderer optimization `322b1b9`: PASS, run https://github.com/cynokronik-coder/sonora-reference-studio/actions/runs/45316617378
- Bus automation test `d19337d`: PASS, run https://github.com/cynokronik-coder/sonora-reference-studio/actions/runs/45316754885
- Earlier Button/navigation/landing/motion-document commits also passed CI.
- Latest project onboarding and Playwright test changes passed both CI and browser smoke; see `45435569990` and `45435569837`. No production deployment or merge was performed.
- Owl first-run tour integration: CI PASS `45439773596`; Playwright PASS `45439773410`; screenshot artifact `14942458232`.
- Julian design review: CI PASS `45443330760`; Playwright PASS `45443330839`; responsive screenshot artifact `14944997220` (six screenshots, retained 90 days).

## Additional implementation since the previous update

- Landing header now switches to a native mobile disclosure below 1024px; Pricing and Account remain available, and the Studio CTA stays visible.
- Landing primary/secondary controls and navigation hit areas meet the 44px target.
- Pricing section switches have 44px hit areas and expose selected state with `aria-pressed`.
- A project-local Playwright smoke script and separate GitHub Actions workflow have been added. First attempt failed before browser installation because the runner image was Ubuntu 26.04; workflow now pins Ubuntu 24.04 and needs a successful rerun.

## Active blockers

1. No connected interactive browser tab / Playwright MCP session; the project’s GitHub Actions Playwright/Chromium runner is available and was used for Resource 11–13.
2. Render preview service `sonora-preview-pr8` follows `main`; pull-request previews are disabled in the inspected configuration.
3. No local source clone/runtime is available in this session; npm/build/test/browser runs are executed through the repository’s existing GitHub Actions workflows.
4. Open PR #79 remains untouched; it was reported as not mergeable.
5. Do not merge, deploy, or change Render settings without authorization.

## Next actions

1. Resource 8 validation was confirmed complete by the user; detailed command output was not accessible to this session.
2. Resource 11 validation is complete on commit `56e96176`; evidence and screenshots are recorded in `.design/waza/RESOURCE-REVIEW.md`.
3. Resource 12 `oil-oil/oil-ui` is complete; review `.design/oil-ui/RESOURCE-REVIEW.md`, artifact `15409666105`.
4. Resource 13 `Nutlope/hallmark` applied on `64236bc`: CI `46487561102` and Playwright `46487561052` passed; 43 files / 376 tests; responsive screenshots self-reviewed. Review: `.design/hallmark/RESOURCE-REVIEW.md`; artifact `15409349468`. Hallmark’s own `sloplint.mjs` was not run because its render adapter requires `puppeteer-core`; the existing Playwright/Chromium runner was used instead, with this deviation recorded.
5. Continue sequentially with Resource 14: `heydamir/unslop`. Preserve live Render QA as an outstanding limitation; do not merge or deploy.


## Work performed in this session

- Corrected `scripts/browser-smoke.mjs` so it tests the global navigation from Dashboard rather than the dedicated Studio route, which intentionally hides the global header (`aa06257`).
- Increased `FlyoutMenu` trigger hit areas to 44px on compact/touch layouts and 40px at `sm` and above; improved trigger label/icon sizing and limited transitions to colour properties (`7004c17`).
- The regular Sonora CI and browser-smoke workflows both pass on current branch head `56e96176`; CI includes `npm test` (43 files / 376 tests) and `npm run build`, while browser smoke verifies the Waza disabled-navigation explanations.


## Resource 12 — Oil UI dashboard pass

- Applied the MIT-licensed `oil-oil/oil-ui` v0.34.10 skill using its `SKILL.md`, `references/light-path.md` and `references/visual-language.md`; retained Sonora's existing design system and did not install its scripts, fonts, media or dependencies.
- Replaced the Dashboard's in-app promotional hero with a compact workspace heading and actual Import/Create/Continue actions; removed the unused static spectrum component; made workflow descriptions easier to read; unified production-space cards on one restrained Sonora surface.
- Preserved existing navigation, workflow destinations, project store, analysis, audio processing, export, settings and billing behavior.
- Final code commits: `e3d44dd` (Dashboard direction) and `283afde` (unused component cleanup and clean responsive screenshot capture).
- Final validation: CI `46483953072` PASS (43 files / 376 tests; TypeScript + Vite build); browser smoke `46483952929` PASS; screenshot artifact `15409666105` inspected at 1440×1000, 768×1024 and 390×844.
- Remaining gap: no connected extension session or branch-specific Render preview was available; this is Playwright Chromium evidence from GitHub Actions, not live Render validation. No independent visual/UX sub-agent review was available; screenshots were self-reviewed.


## Resource 13 — Hallmark visual and UX polish

- Applied the MIT-licensed Hallmark v2.0.0 app-screen and existing-page polish guidance. Read `SKILL.md`, `references/flow.md`, `references/redesign.md`, `references/craft.md`, `references/gates.md`, `references/interaction-and-states.md`, `references/dark-mode.md` and `references/data-viz.md`.
- Dashboard: removed redundant eyebrow labels and decorative step numbering/arrows; clarified disabled guided-matching prerequisite; exposed project progress as an accessible progressbar with current/min/max/value text; improved milestone label legibility and project metadata hierarchy.
- Projects: changed the no-results action from creating another project to clearing the search; clarified row metadata and removed a redundant eyebrow.
- Landing: removed repeated eyebrow labels, glued arrow marks, all-caps miniature metadata and decorative numbering; improved illustrative product-preview label legibility; converted the workflow into a semantic ordered list and retained all existing claims and factual disclosures.
- Kept the Sonora visual system, current product copy/claims, routes, handlers, form behavior, analytics/test hooks, fonts, palette, and all audio/DSP values unchanged. No new dependency or component framework.
- Code commits: `d873715` (Hallmark polish) and `64236bc` (Playwright selector fix and layout cleanup).
- First Playwright attempt caught an ambiguous test selector (`Untitled project` appeared in both the shell and project list); the app behavior was correct. The selector was scoped to `main`, and the final full browser smoke passed.
- Final validation: CI `46487561102` PASS (43 test files / 376 tests and TypeScript/Vite build); browser smoke `46487561052` PASS; screenshot artifact `15409349468` inspected (Landing desktop; Dashboard 1440/768/390; Projects desktop).
- Limitation: the Hallmark-specific `sloplint.mjs --render` adapter was not invoked because its render tier expects `puppeteer-core`, which is not part of Sonora’s dependencies. The existing Playwright/Chromium workflow supplied real browser rendering and regression evidence instead. No connected interactive browser or Render preview was available; no merge or deployment.
