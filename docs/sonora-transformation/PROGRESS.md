# Sonora transformation progress

Last updated: 2026-12-01

## Current state

- [x] Phase 0: repository and project baseline inspected.
- [ ] Phase 1: live application baseline and browser access. **Partially advanced:** the project-local Playwright CI runner now starts Sonora, checks real interactions, and captures screenshots in Chromium and WebKit. Current automated responsive evidence is complete for the four core workspaces; live Render/interactive-browser verification remains separate and open.
- [x] Phase 2: all 19 recursive GitHub repository trees enumerated; file/skill/command/script counts recorded; Sonora-relevant resources inspected.
- [x] Phase 3: implementation sequence, dependencies, and validation gates documented.
- [ ] Phase 4: sequential implementation. **In progress:** implemented and tested first-project flow, responsive landing navigation, shared touch targets, Studio/workspace navigation, Dashboard hierarchy/progress, Projects empty-search recovery, Unslop visual polish, evidence-based offer/pricing review, reusable source provenance, cross-browser reduced-motion coverage, and the Resource 18 field-selector refinement across 13 React files. Resource 19 has been audited as a deliberate no-op for CloudBase-specific code; earlier resource gates and final live-Render validation remain open.

Latest validation (2026-12-01, branch head `55040f641e88dae06ada757b4d660fa6d68815d1`): Sonora CI PASS (run `46546497458`; 43 test files / 376 tests; API syntax, TypeScript and Vite production build passed). Browser smoke PASS in Chromium and WebKit (run `46546497559`). Core workspace responsive checks cover 1024×900, 768×1024, 390×844 and 360×800 for Studio, Reference Match, Mastering and Export; desktop captures cover the principal screens. Screenshot artifact `15438039547` was downloaded and inspected. The pass caught and fixed Mastering's narrow-screen action wrapping, Studio's 360px Add audio target, and implicit mobile grid columns in Reference Match/Mastering. No DSP, audio engine, project model, processing parameter, export algorithm or billing behavior changed.
- [ ] Phase 5: final design polish. **Partially advanced:** Projects onboarding at 375/768/1280px; Landing at 1440/1280/768/390/360px; Dashboard at 1440/768/390px; Pricing at 1440/390px; and Studio, Reference Match, Mastering and Export at 1440 plus 1024/768/390/360px. Final Chromium/WebKit captures were self-reviewed. Remaining gaps are live-Render review and deeper audio-populated success/error states.
- [ ] Phase 6: full browser QA and regression. **Partially advanced:** current branch-head Playwright smoke passes in Chromium and WebKit on `55040f6`; 43 files / 376 unit tests and the production TypeScript/Vite build pass. Responsive checks assert document and workspace-main overflow plus primary-control bounds. Keyboard, touch and reduced-motion checks remain included in the existing smoke suite. Live Render/connected-interactive-browser QA, audio-populated end-to-end rendering and measured performance profiling remain outstanding.
- [ ] Phase 7: final report. Main integration and existing preview deployment are complete (PR #80 squash-merged as `306723ec8d971075b4ddb1696e5f1b1776b1a6d8`; `sonora-preview-pr8` confirmed live on that commit). Final product sign-off still requires real-media audio import/playback/render/export checks, pre-launch Stripe Price ID reconciliation, and any separately measured performance profiling.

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
- `5015de35aa62940af2cc05b347d48ca2239b5ebb` — apply Unslop-guided visual refinement to shared controls, navigation, Landing, Studio, Reference Match and Mastering.
- `6950cb90c7829eacc91d15e3936d50d557ebd133` — adjust final Landing preview label size; final CI and Playwright passes.
- `f08574ba335362c3a94f9eec7976d80063b6145a` — remove the unsupported Pro “Most popular” label and visual ranking; add factual pricing regression assertions.
- `7fc49ef9df31556ff9be170f56283572dc60139b` — capture Plans at real desktop/mobile viewports.
- `e59b97ab2f37a4b008e8117750888dc82edf7572` — capture the plan cards within the app’s scrollable workspace and verify desktop/mobile presentation.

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
5. Resource 14 `heydamir/unslop` is complete on `6950cb9`: CI `46490965003` PASS (43 files / 376 tests; TypeScript/Vite build), Playwright `46490964876` PASS; screenshot artifact `15411857646` inspected. Review `.design/unslop/RESOURCE-REVIEW.md`. Upstream material is CC BY 4.0; attribution recorded.
6. Resource 15 `minhnv0807/ai-business-skills` is complete on `e59b97a`: CI `46494255948` PASS (43 files / 376 tests; TypeScript/Vite build), Playwright `46494255973` PASS; Plans screenshots at 1440px and 390px are in artifact `15411484943`. Review `.design/ai-business-skills/RESOURCE-REVIEW.md`. No pricing numbers, billing settings or payment model changed; Pro's unsupported popularity claim was removed.
7. Resource 16 `yusufkaraaslan/Skill_Seekers` is complete as a docs-only research workflow adaptation. Review `.design/skill-seekers/RESOURCE-REVIEW.md`; reusable template `docs/sonora-transformation/RESOURCE-REVIEW-TEMPLATE.md`. Exact upstream commit `4aed91194d309e0323d5a5904f09a3ef0a3bf07e` on `development`; MIT. Skill Seekers MCP/CLI was not connected or installed; no scrape/enhance/package/upload command is claimed.
8. Resource 17 `Moh4696/open-3d-skills` is complete. All 9 skill entrypoints were inspected; no 3D/video or asset-generation dependencies were added. Playwright verifies reduced-motion emulation and a ≤0.01ms Landing tagline transition. CI `46517010905` PASS (43 files / 376 tests; TS/Vite build); Chromium and WebKit `46517010908` PASS; screenshot artifact `15424283541` inspected, including Pricing cards at 1440px and 390px. Review `.design/open-3d-skills/RESOURCE-REVIEW.md`. No app/audio/billing changes, no merge/deployment.
9. Resource 18 `AvdLee/SwiftUI-Agent-Skill` is complete on `5159bff`: CI `46518560479` PASS (43 files / 376 tests; TypeScript/Vite build), Chromium + WebKit `46518560296` PASS; screenshot artifact `15426268785` uploaded. Review `.design/swiftui-agent-skill/RESOURCE-REVIEW.md`. Applied the portable state-locality principle by narrowing Reference Match transport subscriptions; no SwiftUI, Instruments, Sosumi MCP or new dependencies installed.
10. Resource 19 `TencentCloudBase/CloudBase-AI-Toolkit` is complete as a deliberate no-op for app code. Review `.design/cloudbase-ai-toolkit/RESOURCE-REVIEW.md`. Upstream `main@c8b9ea9f5c058d2324bed4c4cea816e3549c588b`, MIT. Audited 13 root workflow skills and the 31-entry Claude CloudBase skill catalogue; retained only the Operate/Persuade scene distinction, existing-brand override, focused React/browser practices, and deployment/credential safety principles. No CloudBase SDK, plugin, MCP server, backend migration, credentials, hosting or deploy operation added. Keep Render QA outstanding; do not merge or deploy.
11. Prepare the final transformation report only after the remaining open design and live-Render validation gaps are clearly listed.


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


## Resource 14 — Unslop anti-slop refinement

- Source: [Unslop by Damir Sokolovsky (@heydamir)](https://github.com/heydamir/unslop), licensed CC BY 4.0. Read `SKILL.md`, `references/tokens.md`, `references/visuals.md`, `references/effects.md`, `references/signs.md`, `references/rtl.md` and `references/refs.md`. No upstream code, reference images, fonts or story assets were copied; the audit method and principles were adapted with attribution in `.design/unslop/RESOURCE-REVIEW.md`.
- Classified the observed issues as **light slop**: repeated purple gradients/glows on controls and chrome, ambient radial washes, tiny all-caps technical labels, and a width-animated progress fill. Kept Sonora's existing violet palette, Inter/JetBrains Mono families, dark workstation shell, routes, screen order, content and product functionality.
- Replaced shared primary-button gradients with a solid deep violet surface that maintains white-text contrast; removed colored shadows/glows from active icons, tabs, navigation, logo tiles, account controls and active mastering styles. Kept meaningful active-state fills, status colours, readiness ring, audio waveforms and signal distinctions.
- Removed non-informative ambient radial washes and landing grid overlay; simplified the landing preview; changed its single series to one accent; retained its explicit illustrative/non-live-data disclosure and raised preview annotations to at least 11px.
- Converted shared section labels and Reference Match/Mastering status labels to sentence case and more readable sizes. Changed the shared ProgressBar from width animation to transform scaling.
- Final code commits: `5015de3` and `6950cb9` (the latter fixes the final 10px preview caption caught by Playwright).
- Final validation: CI `46490965003` PASS (43 test files / 376 tests; TS/Vite build, 111 modules); Playwright `46490964876` PASS; screenshots artifact `15411857646` downloaded and self-reviewed (Landing desktop/mobile/tablet; Dashboard desktop/tablet/mobile; Studio; Reference Match; Mastering; Export; Analysis; Settings; Projects).
- No DSP/audio engine, project model, processing parameter, export or billing changes; no new dependencies, no image/story-video output, no merge/deployment. Live Render and connected interactive browser remain unavailable; screenshots are from the existing GitHub Actions Chromium runner.


## Resource 15 — AI business skills: positioning, offer and pricing audit

- Source: [minhnv0807/ai-business-skills](https://github.com/minhnv0807/ai-business-skills), root MIT license and `NOTICE.md` inspected. Read `AGENTS.md`, the foundation `product-marketing-context-global` skill, and the English global skills for pricing strategy, offer design, positioning, go-to-market and landing-page brief. No installer, agent, script or new dependency was run or copied.
- The source repository's README, metadata description and enumerated skill tree do not agree on the total skill count; Sonora uses only the relevant English/global guidance and does not import the whole collection.
- Reconciled the offer with the real product: Free/Creator/Pro/Studio allowances are 10/100/400/1,200 connected-AI credits per month; local DSP, analysis, projects and offline export remain available on every plan. This matches the server's `PLAN_LIMITS` and the Monetization comparison table.
- The UI labels subscription, credit-pack, marketplace, team and partner amounts as proposals. `.env.example` leaves `SONORA_BILLING_ENABLED=false`; the server creates checkout using separate Stripe Price IDs. The status endpoint returns configuration booleans, not actual price amounts. Therefore exact Price ID amount/currency/interval parity and applicable VAT remain a pre-launch verification gate; this audit does not claim that live Stripe prices equal the proposal values.
- Removed the unsupported Pro “Most popular” badge and its special card/CTA/table styling because no actual sales, subscription or customer-preference data was found. All four plans now have equal visual treatment. No price, credit allowance, tier, commission, marketplace price or billing behavior was changed.
- Positioning supported by the product itself: “For independent artists and producers who want to understand and control their mix/master decisions, Sonora compares measurable characteristics against a chosen reference and lets users inspect and edit their processing before rendering.” Differentiators are the implemented local audio/DSP workspace, reference measurements, editable user-approved processing and offline export/verification. Claims of market leadership, unique accuracy, guaranteed outcomes or popularity are not supported.
- Unknowns recorded rather than guessed: validated ICP and primary launch geography; customer interviews and willingness to pay; AI cost per request and gross margin; activation, conversion, retention, churn and support costs; competitor pricing evidence; testimonials and measured customer outcomes. No GTM calendar, CAC/LTV, revenue forecast, guarantee or competitor superiority claim was created.
- Code commit `f08574b` removed the popularity claim; Playwright capture commits `7fc49ef` and `e59b97a` added correct 1440px/390px Pricing screenshots and no-overflow assertions.
- Final validation on branch head `e59b97a`: CI `46494255948` PASS (43 files / 376 tests; TypeScript/Vite build); Playwright `46494255973` PASS; artifact `15411484943` inspected, including `plans-cards-desktop.png` (1440×1000) and `plans-cards-mobile-390.png` (390×844).
- No plan/pricing amount changes, no Stripe secret or Render setting changes, no new dependency, no merge/deployment. Live Render billing configuration was not inspected; the launch price-reconciliation requirement remains open.


## Resource 16 — Skill Seekers source-ingestion and provenance workflow

- Source: [yusufkaraaslan/Skill_Seekers](https://github.com/yusufkaraaslan/Skill_Seekers), default branch development, upstream commit 4aed91194d309e0323d5a5904f09a3ef0a3bf07e; root MIT license inspected. Relevant material read: AGENTS.md, CLAUDE.md, skills/skill-seekers/SKILL.md, distribution/claude-plugin/skills/skill-builder/SKILL.md, create/install commands, docs/features/BOOTSTRAP_SKILL.md, the first-skill walkthrough, design-system and frontend-testing workflow presets, prompt-injection workflow, pyproject.toml, requirements.txt, .env.example and .gitmodules.
- The project turns documentation/code/PDF/video and other sources into structured skill/reference packs. Its documented pipeline is detect → config/estimate → scrape → optional AI enhancement → package → optional export. The bootstrap feature combines a curated header with auto-generated code patterns/API docs/test examples/how-to references and a metadata manifest. It also documents an optional search index and incremental updates.
- Source-quality warning: repository files drift. pyproject.toml and AGENTS.md say v3.11.0 while README badge/docs tutorial say v3.9.0, and the tutorial's expected CLI output says v3.6.0. README and AGENTS also differ on source/platform counts. These counts were not repeated as verified facts.
- Security: upstream provides a prompt-injection scan workflow for role-assumption, override, delimiter, comment/hidden Unicode, social-engineering and encoded-payload patterns. It is an LLM review prompt, not a security guarantee. Sonora's external source material remains untrusted data; no embedded source instructions were executed or followed.
- Compatibility decision: Skill Seekers is a full Python ingestion/packaging tool, not a UI or runtime Sonora feature. Its core install pulls a large Python dependency set including Anthropic, LangChain and LlamaIndex; MCP/video/vector-db/UI extras add still more. Its tests require editable installation. The Skill Seekers MCP/CLI actions are not present in this session, so no CLI, scrape, enhance, upload, vector export or install action was performed. No dependencies or source code were added.
- Applied result: added docs/sonora-transformation/RESOURCE-REVIEW-TEMPLATE.md to make future resource reviews reproducible and source-grounded. It records exact upstream ref/commit, license/attribution, files and skill paths, tool invocation status, facts vs recommendations, source drift, prompt-injection/trust check, compatibility, code/no-code decision, tests/screenshots and unresolved gaps. The existing roadmap remains the resource index; no duplicate catalogue was introduced.
- Review: .design/skill-seekers/RESOURCE-REVIEW.md. No app code, UI, audio/DSP, project data, billing or Render configuration changed; no new dependencies, merge or deployment.


## Resource 17 — Open 3D Skills: motion and browser-check methodology

- Source: [Moh4696/open-3d-skills](https://github.com/Moh4696/open-3d-skills), root MIT license inspected. Exact upstream snapshot: `main@abb53d2322de84e18c644c4fb43bbddd2cb6ca7e` (2026-11-30). README and tree enumerate nine `SKILL.md` entrypoints, while repository metadata still says “Eight agent skills”; the discrepancy is recorded rather than repeated as fact.
- Read all nine skills: `threejs-scene`, `scroll-film`, `motion-assets`, `alpha-cutout`, `cursor-rig`, `exploded-view`, `render-reel`, `site-check` and `frame-capture`; additionally inspected the `site-check` and `motion-assets` scripts.
- Compatibility decision: Sonora is an audio workstation and reference-matching tool, not a 3D marketing site. Three.js scenes, scroll films, transparent video, cursor rigs, exploded product models and render reels add canvas/GPU, media weight and extra runtime paths without improving the core task. No assets, videos, npm/Python packages or upstream scripts were copied or generated.
- Applied the `site-check` browser-review principles using Sonora's existing Playwright runner: it already records page errors, app console errors, failed requests, responsive overflow, page states and screenshots in both Chromium and WebKit. Extended the reduced-motion test to verify `prefers-reduced-motion: reduce` is actually emulated and that the Landing tagline's computed transition is no more than 0.01 ms (the app's intended global reduced-motion duration).
- A test-only mobile Pricing synchronization fix was also made in `f9a8499`: after a mobile `#plans` navigation, the browser waits for the plan heading before resolving the card locator. This repairs a WebKit timing failure introduced by the Resource 15 Pricing screenshot addition; no Monetization UI or behavior changed.
- The first reduced-motion assertion used a textual `0s` comparison and failed because Chromium serializes Sonora's correct 0.01 ms value as `1e-05s`. Commit `0c9b722` changed this to a numeric unit-aware comparison, retaining the strict 0.01 ms ceiling. This is a test correction, not an app bug.
- Review: `.design/open-3d-skills/RESOURCE-REVIEW.md`. App code, audio/DSP, project data, billing, Render settings and dependencies remain untouched. No merge or deployment.


## Resource 18 — SwiftUI Agent Skill: portable state and rendering principles

- Source: [AvdLee/SwiftUI-Agent-Skill](https://github.com/AvdLee/SwiftUI-Agent-Skill), upstream `main@62bd760f005093d1e2e4de5db156e456a5f96400`; root MIT license inspected. Read both skill entrypoints, the SwiftUI expert workflow, state, view-structure, performance, focus, accessibility, animation, layout, latest-API and Instruments references, plus the API-update maintenance skill and scan manifest.
- SwiftUI-only APIs, property wrappers, navigation, Liquid Glass, `xctrace`/Instruments, the Sosumi-dependent Apple API updater and macOS/iOS-specific guidance are not applicable to this React/Vite browser app. No Swift code, tools, scripts, dependencies or platform integrations were installed.
- Portable principles retained: narrow state subscriptions to the exact values a component consumes; avoid letting high-frequency playback state fan out into unrelated screens; keep frequently changing data close to its consumer; avoid broad root-level animation; use semantic controls and explicit focus/keyboard paths; measure before applying expensive optimizations. No architecture mandate imported.
- Applied one evidence-based code change: `src/screens/ReferenceMatch.tsx` previously selected the whole `transport` object but used only its loop enabled/start/end fields. The audio host updates `transport.position` during playback, replacing the transport object. Narrowed the component to three primitive Zustand selectors so playhead movement alone no longer invalidates the Reference Match screen. Loop values, playhead, audio engine and all processing behavior remain unchanged.
- No Instruments trace was recorded and no performance metrics were collected; this is a subscription-scope optimization derived from the source dependency graph, not a measured FPS/latency claim. Sosumi MCP was unavailable, so no current Apple API deprecation scan was attempted.
- Review: `.design/swiftui-agent-skill/RESOURCE-REVIEW.md`. Code commit `5159bff`; CI `46518560479` PASS (43 test files / 376 tests; TypeScript/Vite build); Chromium + WebKit `46518560296` PASS; screenshot artifact `15426268785` uploaded. No app UI, DSP, audio engine, project model, billing or Render configuration changes; no new dependencies, merge or deployment.


## Resource 19 — CloudBase AI Toolkit: provider and UI compatibility review

- Source: [TencentCloudBase/CloudBase-AI-Toolkit](https://github.com/TencentCloudBase/CloudBase-AI-Toolkit), upstream `main@c8b9ea9f5c058d2324bed4c4cea816e3549c588b`; root MIT license inspected. Root README describes CloudBase MCP, backend skills and deploy/operations workflows. Inventory: 13 root workflow-skill entrypoints and 31 top-level Claude CloudBase skill entrypoints (plus agent-specific mirror packages).
- Exact relevant material inspected: `README.md`, `AGENTS.md`, `package.json`, `cloudbaserc.json`, `config/.claude/skills/ui-design/SKILL.md` and `checklist.md`, `web-development/SKILL.md`, `frameworks.md`, `browser-testing.md`, `cloudbase-code-review/SKILL.md` and `references/RULES_INDEX.md`, `cloudbase-platform/SKILL.md` and its change-safety/deployment/sensitive-runtime-data protocols, plus the auth, MCP and PostgreSQL skill entrypoints.
- UI transfer: CloudBase classifies pages as Persuade, Operate or Read. Sonora Landing is Persuade; Dashboard, Projects, Studio, Reference Match, Mastering, Export and Settings are Operate. The skill's stability/predictability advice for Operate surfaces is already reflected in Sonora's existing design system and navigation. Its default prohibition on violet/Inter is explicitly overridden by a real existing source of truth: `design-system/sonora/MASTER.md` mandates the violet interaction accent, Inter and JetBrains Mono. No palette/font change or new design framework justified.
- Web transfer: respect the existing router/framework, keep state local or use the existing shared store, avoid broad refactors, preserve TypeScript safety and validate visible flows in a browser. Sonora already uses React 18/Vite/Tailwind/Zustand and its Chromium + WebKit Playwright CI suite. The upstream `agent-browser` command is not part of this session; no unsupported invocation is claimed.
- Backend decision: the toolkit is a Tencent CloudBase provider integration with MCP operations for database, auth, functions, storage, hosting and deployment. Sonora's current `package.json` contains no CloudBase SDK or MCP server dependency; adding the CloudBase plugin would add a second backend/provider and environment/credential/deployment workflow without a user requirement. No CloudBase SDK, MCP server, CLI, plugin, npm package, account login, cloud environment, database, hosting service or secret was created or connected.
- Security principles recorded: do not expose runtime credentials or full request headers; treat provider-injected context as sensitive; use an explicit deployment gate and user confirmation before public exposure. These CloudBase-specific protocols were read but not installed as code. No CloudBase runtime exists in Sonora to which SEC001 could be applied.
- Source versioning note: the root npm package reports `1.7.3`, while README recent-update and skill frontmatter use `2.37.x`/`2.37.9`; these are recorded as separate package/skill version namespaces rather than silently conflated.
- Decision: deliberate no-op for application code. Review `.design/cloudbase-ai-toolkit/RESOURCE-REVIEW.md`. No app UI, Supabase/Render configuration, audio/DSP, project data, billing or production setting changed; no new dependencies, merge or deployment.


## 2026-12-01 — Main integration and preview confirmation

- Consolidated transformation PR [#80](https://github.com/cynokronik-coder/sonora-reference-studio/pull/80) was squash-merged into `main`.
- Main commit: `306723ec8d971075b4ddb1696e5f1b1776b1a6d8`.
- CI and browser checks passed on the PR head `455fdb5b5439a8fc491998c55130135781a30f0f`: 43 test files / 376 tests, API syntax, TypeScript/Vite production build, Playwright Chromium and WebKit.
- Existing Render preview `sonora-preview-pr8` auto-deployed main commit `306723e`; Render deployment `dep-dc71g86q1p3s73cru75g` is confirmed `live`. Preview URL: https://sonora-preview-pr8.onrender.com
- No Render settings were modified. The separate production service `sonora-vpwo` was not deployed and retains its existing auto-deploy-disabled configuration. Historical PR #79 remains untouched.
- The connected interactive browser extension was unavailable in this session; the successful Playwright Chromium/WebKit screenshots are retained in artifact `15438039547`. Render confirmed the deployment is live, but the web inspection proxy could not fetch the page.
