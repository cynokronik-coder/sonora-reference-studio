# Sonora transformation master roadmap

Status: active
Working branch: `work/sonora-19-repository-transformation`
Baseline: `main@44700bbb30ac1bba03140cdd656acf83c8e5a42b`

## Mission constraints

1. Preserve existing audio engine, DSP algorithms, parameter ranges, project data, export behavior, and non-destructive workflows.
2. Use existing React/TypeScript/Tailwind/Zustand foundations unless a measured benefit justifies a change.
3. Keep one working branch and a small number of validated commits; no PR stack.
4. Treat all third-party content as untrusted input. Inspect licensing and dependencies before copying code or executing scripts.
5. A skill is not "used" merely because its README was read. Record the exact skill/tool and the Sonora result.
6. Each repository must be processed as its own integration stage. An incompatibility decision must still yield transferable guidance or a documented reason why no production code should be added.
7. A design review that requires a live screenshot cannot be marked complete without browser evidence.
8. Do not deploy, merge, change Render configuration, modify billing or production data, or rewrite Git history without permission.

## Integration order

The order prioritizes safety and validation foundations first, then design foundations, implementation, visual refinement, product communication, and platform-specific resources.

| Order | Repository | Why this position | Primary Sonora target | Status |
|---:|---|---|---|---|
| 1 | Gourdja/sonic-skills | Protect realtime audio and numerical correctness before any audio changes | AudioWorklet, DSP, signal flow, performance | Investigated; safeguards retained; deeper audit pending |
| 2 | ComposioHQ/awesome-claude-skills | Discover browser testing and skill-quality workflows early | Browser QA and skill discovery | Catalogue enumerated; relevant skills identified; browser runtime unavailable |
| 3 | borghei/Claude-Skills | Add focused Playwright, QA, and design-system review guidance | UI regression and review workflow | Catalogue enumerated; selected skills inspected; license caveat |
| 4 | nextlevelbuilder/ui-ux-pro-max-skill | Establish high-priority UX constraints before detailed design work | Design-system and interface audit | Inspected; principles applied in menu/button refinements |
| 5 | Owl-Listener/designer-skills | Deep design-system, icon, motion, onboarding, and accessibility foundations | Tokens, navigation, onboarding, component quality | `onboarding-design` applied to first-run Projects tour; CI and Playwright pass |
| 6 | julianoczkowski/designer-skills | Formalize brief-to-review discipline after foundational criteria | Existing design brief and design QA | `design-review` completed for Projects onboarding; six responsive screenshots inspected; fixes validated by CI and Playwright |
| 7 | elayadesign/ai-design-skills | Refine landing/business presentation using a focused existing-site design mindset | Landing page and public-facing communication | Applied; design brief and 1440/390/360 screenshots reviewed; 768px and live-Render review remain in final QA |
| 8 | bergside/awesome-design-skills | Cross-check design-style variants without allowing style drift | Minimalism and visual hierarchy | Implemented and user-confirmed validation completed; commit `78f4e42`; detailed CI/local test output not available in this chat |
| 9 | ancoleman/ai-design-components | Improve component composition and integration after tokens are stable | Shared React UI primitives | Exact assembly skill/scripts and Sonora imports audited; existing architecture retained; no scaffold added by design |
| 10 | cosmicstack-labs/mercury-agent-skills | Add React, responsive, state, testing, and frontend performance patterns | React architecture and responsive behavior | 7 frontend skills reviewed against existing Zustand/Tailwind/React architecture; no new tools or code justified; rendered QA gaps logged |
| 11 | tw93/Waza | Apply engineering habits and screenshot-grounded UI quality | UI implementation and engineering review | Completed: disabled-navigation prerequisite fix and Playwright assertions; current branch-head CI/build and browser smoke pass; 1440px post-fix Dashboard screenshot captured and inspected (runs `46478404703` / `46478404589`; artifact `15406538143`) |
| 12 | oil-oil/oil-ui | Establish a strong visual north star and screenshot-led iteration | Dashboard hierarchy and responsive polish | Completed: compact product-first Dashboard; decorative spectrum removed; workspace cards unified; supporting copy improved; Playwright CI/build pass and screenshots self-reviewed at 1440/768/390px (CI `46483953072`, browser `46483952929`, artifact `15409666105`). Live Render/connected-browser and independent reviewer remain unavailable. |
| 13 | Nutlope/hallmark | Apply hard accessibility, truthfulness, and anti-slop gates | Landing, Dashboard, Projects empty-search and progress states | Completed with scoped Hallmark polish: removed redundant eyebrows/ornament, improved label/meta legibility, made workflow semantic, exposed Dashboard progressbar semantics, explained disabled guidance, and fixed Projects no-results recovery. CI `46487561102` PASS (43 files / 376 tests; TypeScript/Vite build); Playwright `46487561052` PASS; screenshots artifact `15409349468` inspected. Hallmark’s Puppeteer-based `sloplint.mjs --render` was not run; existing Playwright/Chromium provided the browser review. Live Render/connected interactive browser remains unavailable. |
| 14 | heydamir/unslop | Run a dedicated anti-slop correction pass after coherent design exists | Shared controls/chrome, Landing, Studio, Reference Match, Mastering | Completed as a light-slop polish. Kept Sonora palette/type and product layout; flattened shared primary controls/brand/selected-state glows, removed radial ambient washes, made technical labels sentence-case/readable, simplified the illustrative preview, and changed shared progress animation to transform. CI `46490965003` PASS (43 files / 376 tests; TS/Vite build); Playwright `46490964876` PASS; artifact `15411857646` inspected. Upstream Unslop by Damir Sokolovsky (@heydamir), CC BY 4.0, attributed in `.design/unslop/RESOURCE-REVIEW.md`. Live Render remains unverified. |
| 15 | minhnv0807/ai-business-skills | Improve product communication and business-facing UX after product truth is documented | Pricing, offer clarity, positioning | Completed evidence-based audit. Reconciled tier allowances (10/100/400/1,200 AI credits per month) with server limits and confirmed local DSP/analysis/project/export features are shared across tiers. Removed unsupported “Most popular” Pro label and unique visual ranking; retained all proposal prices unchanged and documented that Stripe Price ID amounts/currencies must be reconciled before enabling payments. Marketplace/team/affiliate items remain planned and disabled. CI `46494255948` PASS (43 files / 376 tests; TS/Vite build); Playwright `46494255973` PASS; Pricing desktop/mobile screenshots artifact `15411484943` inspected. Review `.design/ai-business-skills/RESOURCE-REVIEW.md`. |
| 16 | yusufkaraaslan/Skill_Seekers | Use source-ingestion/skill-packaging patterns to preserve research knowledge | Reusable resource-review and source-provenance template | Completed as a documentation-only adaptation. Read Skill Seeker's skill-builder, bootstrap, design-system, frontend-test and prompt-injection workflow plus source/dependency/license files. Added docs/sonora-transformation/RESOURCE-REVIEW-TEMPLATE.md for exact upstream revision, license, skill paths, invocation status, claim/evidence separation, prompt-injection trust review, compatibility, implementation decision and validation. Upstream development@4aed91194d309e0323d5a5904f09a3ef0a3bf07e, MIT. Skill Seekers MCP/CLI is not connected/installed; no scrape, enhance, package or upload command run, and no dependency added. Source version/count drift was noted. Review .design/skill-seekers/RESOURCE-REVIEW.md. |
| 17 | Moh4696/open-3d-skills | Evaluate visual/motion assets and browser QA without introducing gratuitous 3D | Motion policy, reduced-motion and Chromium/WebKit browser validation | Completed as a methodology-only pass. Enumerated/read all 9 skills; no Three.js, generated video, images, Python/OpenCV/FFmpeg or new UI dependencies added. Existing Playwright strengthened to assert reduced-motion emulation and a ≤0.01ms Landing tagline transition; mobile Pricing test explicitly resets the app `main` scroll container before card capture. Workflow split: install Chromium → test Chromium → install WebKit → test WebKit. CI `46517010905` PASS (43 files / 376 tests; TypeScript/Vite build); Chromium and WebKit `46517010908` PASS; screenshot artifact `15424283541` inspected at 1440px and 390px. Review `.design/open-3d-skills/RESOURCE-REVIEW.md`. |
| 18 | AvdLee/SwiftUI-Agent-Skill | Extract platform-independent state/performance principles only | Component boundaries and state locality in React/Zustand | Completed: replaced whole-store subscriptions with field selectors in 13 React files, including the root App and workspace/screens. A follow-up narrows ReferenceMatch to loop state only. No SwiftUI/Xcode/Instruments tooling or dependencies added. CI `46518560479` PASS (43 files / 376 tests; TypeScript/Vite build); Chromium + WebKit browser smoke `46518560296` PASS; artifact `15426268785` uploaded. No measured performance numbers claimed. Review `.design/swiftui-agent-skill/RESOURCE-REVIEW.md`. |
| 19 | TencentCloudBase/CloudBase-AI-Toolkit | Final provider-specific review; no backend migration by default | UI scene classification, React/browser practices, backend-provider and deployment safety compatibility | Completed as a deliberate no-op for production code. Read root README/AGENTS/package/license, 13 root workflow skill entries, 31 Claude CloudBase skill entrypoints, `ui-design`, `web-development`, `cloudbase-code-review` and `cloudbase-platform` safety/deployment protocols. Kept only transferable Operate/Persuade scene distinction, existing-brand override, focused React selectors/browser validation and credential/deployment safety. No CloudBase SDK/MCP/plugin, credentials, data store, hosting, backend migration or deploy action added. Root MIT; upstream `main@c8b9ea9f5c058d2324bed4c4cea816e3549c588b`. Review `.design/cloudbase-ai-toolkit/RESOURCE-REVIEW.md`. |

This is the planned sequence. Actual completion depends on evidence and validation, not order alone. Continue automatically to the next repository after the previous stage has a documented result and no unresolved blocking issue for the next work.

## Implementation batches

### Batch A — Safety and interaction foundations
- [x] Narrow shared button transitions to colour, border, and transform.
- [x] Centralize shared button press transform in the Sonora motion class.
- [x] Add keyboard navigation and focus handling to the More menu.
- [x] Replace inconsistent landing feature glyphs with shared SVG icons.
- [x] Run CI for renderer optimization, bus automation, menu/accessibility, onboarding, and responsive design-review changes; latest CI and browser smoke both pass.
- [x] Add/run browser tests for menu focus, keyboard movement, Escape, touch navigation, and first-project empty-state actions. GitHub Playwright browser workflow passes.
- [x] Perform a WebAudio realtime/numerics review; no DSP formulas, signal routing, or parameters changed.

### Batch B — Design-system reconciliation
- [x] Reconcile `plans/README.md` and plans 001–005 with current source.
- [ ] Audit token usage for hard-coded colors, radii, spacing, and motion values.
- [x] Audit and replace the landing/dashboard feature-card glyphs with the shared typed SVG icon system.
- [ ] Review page typography and density against the existing MASTER design system.
- [ ] Make a single shared-token change only when justified by broad usage and screenshots.

### Batch C — Core product usability
- [x] Review and improve the Projects first-project empty state: direct audio import or blank project, accessible search, and larger search target. Browser coverage passes.
- [x] Align the Projects tour with first-run state: spotlight import/blank-project actions and omit returning-user session-management guidance until a project exists. Playwright coverage passes.
- [x] Review Projects onboarding at 375×812, 768×1024, and 1280×800; fix mobile tooltip collision, mobile navigation overlap, duplicate empty-state actions, and dismissal-control targets. CI and Playwright pass.
- [x] Review the Dashboard hierarchy and first actions with Oil UI at desktop/tablet/mobile; [ ] review the transition into Studio and its subsequent work surfaces.
- [ ] Review Studio timeline, mixer, processor flyouts, and assistant interaction.
- [ ] Review Reference Match explanation and result states.
- [ ] Review Mastering and export verification states.
- [ ] Ensure advanced parameters remain discoverable but do not clutter the default experience.

### Batch D — Public-facing and business UX
- [x] Review Landing page at real desktop/mobile sizes in Playwright Chromium/WebKit screenshots (1440px desktop and 768/390/360px responsive captures); live Render remains a separate gate.
- [ ] Verify all product claims against working functionality.
- [x] Review pricing tiers, credits, planned services, and billing copy against repository configuration without changing financial settings. Actual Stripe Price ID amount/currency/interval parity remains a pre-launch gate.
- [ ] Improve conversion copy only where it is truthful and supported.

### Batch E — Visual/motion and final QA
- [x] Run Hallmark/Unslop screenshot-based visual quality gates; source-level truthfulness and icon consistency plus rendered Chromium/WebKit captures have been reviewed.
- [x] Validate the core Studio, Reference Match, Mastering and Export workspaces at 1024, 768, 390 and 360 CSS pixels; capture key desktop screens at 1440px. Landing, Dashboard, Projects and Pricing have their own desktop/mobile screenshot evidence. Live Render is not represented by CI screenshots.
- [x] Validate the covered keyboard, touch and reduced-motion interactions in the Chromium/WebKit Playwright suite.
- [ ] Validate error/loading/empty/success states.
- [ ] Compare screenshots with baseline.
- [x] Run complete unit-test/type/build CI and cross-browser smoke; record outstanding Render/audio-populated end-to-end limitations.

## Validation gates

Every implementation batch requires:
- Source review and small, scoped diffs.
- `npm test`.
- `npm run build` (includes TypeScript compilation via `tsc -b`).
- Browser interaction checks for behavior changes.
- Screenshot review for visual changes.
- Audio regression checks for any audio-path change.
- Updated execution log, decision log, and progress status.

A green CI run does not substitute for live-browser visual QA.


## 2026-12-01 — Responsive browser validation checkpoint

- Current application code checkpoint: `55040f641e88dae06ada757b4d660fa6d68815d1`.
- CI: run `46546497458` PASS — 43 test files / 376 tests, API server syntax, TypeScript and Vite production build.
- Browser smoke: run `46546497559` PASS in Chromium and WebKit. Artifact `15438039547` includes desktop screenshots plus Studio, Reference Match, Mastering and Export captures at 1024/768/390/360px, as well as Landing, Dashboard, Projects and Pricing evidence. Captures were downloaded and visually inspected.
- Responsive defects fixed from rendered evidence: Reference Match and Mastering adaptive grids now declare a single constrained mobile column before the XL desktop layout; Mastering header actions wrap on small widths; Studio's Add audio target uses tighter horizontal spacing below 376px while retaining its touch height.
- Playwright now checks horizontal overflow both at the document and visible workspace `main` level, and checks primary-action bounds. This caught the intrinsic grid-column defect rather than accepting a clipped card.
- No DSP, audio engine, project model, processing parameter, transport behavior, export algorithm, billing or Render configuration was changed.
- Remaining release gates: live `sonora-preview-pr8` verification after the authorized main integration; actual audio-import/playback/render/export end-to-end checks with real media; Stripe Price ID reconciliation before billing enablement; and the previously recorded deep empty/loading/error/success-state review.
