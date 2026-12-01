# Decision log

## 2026-11-24 — Use one working branch

Decision: create and use `work/sonora-19-repository-transformation` from the current `main` baseline.

Reason: the repository has many old feature branches and an open PR #79 reported as not mergeable. A single working branch avoids creating more branch/PR complexity.

Boundary: no push to main, merge, production deploy, force push, or history rewrite.

## 2026-11-24 — Do not merge PR #79

Decision: leave PR #79 untouched.

Reason: GitHub reported it as non-mergeable during inspection; its intended base/head chain is historical and is not the current main baseline. The current main already contains the merged DSP and floating-assistant consolidation required for this transformation.

## 2026-11-24 — Treat Render preview as read-only

Decision: do not change the preview service configuration.

Reason: the preview Render service currently follows main and PR previews are disabled in the inspected configuration. Changing service branch or enabling previews is an infrastructure modification and requires authorization.

## 2026-11-24 — Keep audio processing code out of the first UI passes

Decision: no DSP/audio-engine modifications.

Reason: the project uses a shared realtime/offline processing graph; no measured defect or audio test harness justified changing verified processing paths. Sonic Skills review reinforces realtime allocation, blocking, numerical correctness, worst-case performance, and signal-flow discipline.

## 2026-11-24 — Centralize shared Button motion

Decision: the shared Button's press transform belongs in `.sonora-button-motion`; only colour/background/border/transform properties are transitioned.

Reason: avoid a broad `transition: all`-style effect and avoid animating shadow/filter. Keep button dimensions, variants, semantics, and visual identity unchanged.

## 2026-11-24 — Implement expected menu keyboard behavior

Decision: the More menu supports Up/Down/Home/End, initial item focus, Escape close and focus return, plus menuitemradio semantics for interface mode.

Reason: a visible menu should work beyond mouse hover/click and should communicate the selected interface mode to assistive technology.

## 2026-11-24 — Reuse Sonora's SVG icon system

Decision: Landing feature cards use the existing `Icon` component rather than Unicode pictographs.

Reason: this preserves one icon family, known line weight, scalable SVG rendering, and consistent alignment. No new icon dependency or arbitrary external assets.

## 2026-11-24 — Do not force third-party frameworks into Sonora

Decision: external skills are used as workflows and design references; do not install entire catalogues, introduce CloudBase, introduce SwiftUI, or add 3D to the core audio UI without a demonstrated product need.

Reason: preserve maintainability, product coherence, and existing service boundaries. Large catalogues contain many unrelated SaaS integrations and some licensing differences.

## 2026-11-24 — Use responsive Playwright evidence for feature-scoped design reviews

Decision: use Sonora's project-local Playwright runner in GitHub Actions when no connected Playwright MCP or interactive browser tab is available; retain the screenshots as workflow artifacts and inspect them before recording a review as complete.

Reason: this provides real rendered browser evidence and repeatable viewport checks without adding a new runtime dependency. It is sufficient for a scoped feature review, but does not replace full product QA in a connected browser or a branch-specific Render preview.

Evidence: Projects onboarding review at 375×812, 768×1024, and 1280×800; CI `45443330760` PASS; Playwright `45443330839` PASS; artifact `14944997220`.

## 2026-11-24 — Keep first-run Projects actions to two clear choices

Decision: when no projects exist, hide the project search field and header `New project` button; show only `Import a song` and `Create blank project`. Keep search and `New project` when a project list exists.

Reason: the empty state has nothing to search, and a duplicate header creation action makes the first step less clear. The two remaining actions represent the actual supported first-project paths.

## 2026-11-24 — Place the mobile guided tour inside More navigation

Decision: hide the standalone Tour button below the `sm` breakpoint and expose `Start guided tour` as a More-menu item. Restore focus to the More trigger before opening the dialog.

Reason: at 375px the desktop header controls overlapped and the More button intercepted the Tour button. The mobile menu provides a reachable, non-overlapping entry while preserving focus restoration.

## 2026-11-30 — Preserve Sonora's visual identity during Clean-style review

Decision: use the Clean skill's legibility, whitespace, token consistency, explicit-state, keyboard and reduced-motion criteria, but do not replace Sonora's palette, fonts, or component system with the upstream defaults.

Reason: the Clean skill's example palette and typography are generic starting values. Sonora's active MASTER design system already establishes a cohesive dark audio-workstation identity. Only the Mastering preset metadata label with visibly undersized, low-contrast text was increased; broader token and typography audits remain in Batch B.

## 2026-11-30 — Retain Sonora's existing component assembly

Decision: do not introduce the AI Design Components scaffold, separate `tokens.css`, a light/dark ThemeProvider, generated barrel exports, or its validators unchanged.

Reason: Sonora already has a single token stylesheet, corresponding Tailwind mappings, an existing dark-only product direction, shared typed UI primitives/icons/visualizations and direct screen imports. The upstream scripts assume the library's token names and file conventions; one validator only scans CSS and misses Tailwind utility styling in TSX. No demonstrated import defect warrants adding indirection.

## 2026-11-30 — Measure before route-level performance changes

Decision: do not introduce lazy screen loading, bundle-analysis tooling, service-worker caching or a new image stack based only on generic performance recommendations.

Reason: Mercury's web-performance skill requires measurement before optimization. Sonora's App currently imports screen modules eagerly, but this session did not have route-level bundle attribution or LCP/INP/CLS data to prove that it is the actual user bottleneck. Capture a baseline first; keep any future change scoped and compare before/after.


## 2026-11-30 — Make the in-app Dashboard a focused studio home

Decision: replace the Dashboard's promotional hero and decorative spectrum with a compact workspace title/action row; unify the three workspace cards and strengthen supporting-copy legibility.

Reason: the Dashboard is an authenticated production workspace rather than the public landing page. Artists should see the real import/create actions and workflow earlier; the static spectrum was not a project measurement and added no task value. Retain the Sonora dark/violet identity, existing Inter/JetBrains Mono typography, typed icons and reusable components.

Validation: GitHub CI `46483953072` PASS (43 files / 376 tests; TypeScript and Vite build); Playwright browser smoke `46483952929` PASS; screenshots at 1440×1000, 768×1024 and 390×844 inspected (artifact `15409666105`). This remains a CI-rendered browser review, not live Render QA; no independent visual-review agent was available.


## 2026-11-30 — Polish existing Sonora screens with Hallmark without changing the product system

Decision: apply Hallmark's app-screen and existing-page polish guidance to Landing, Dashboard and Projects, but retain Sonora's locked dark/violet design system, typography, routes, copy claims and audio behavior.

Reason: the product already has a coherent visual direction. The useful Hallmark changes are the universal clarity/accessibility rules: remove redundant tracked-cap eyebrows, decorative arrows and fake step numbering; use readable sentence-case labels; make progress programmatically understandable; explain disabled prerequisites; and ensure an empty search offers the action that actually recovers from it. Avoid importing a new theme or a second set of tokens.

Validation: CI `46487561102` PASS (43 test files / 376 tests; TypeScript and Vite build); Playwright `46487561052` PASS; screenshots at Dashboard desktop/tablet/mobile and Landing desktop inspected (artifact `15409349468`). Hallmark's standalone `sloplint.mjs --render` was not run because its render adapter needs `puppeteer-core`; the existing Playwright/Chromium browser workflow was used instead. Live Render validation remains outstanding.


## 2026-11-30 — Apply Unslop as a light polish, not a new theme

Decision: classify Sonora's visible issues as light slop and correct the repeated signs in shared components and key screens. Keep the existing Sonora violet palette, typography, shell, content, routes and workflow behavior.

Direction: a precise, musical, measured control room — graphite/ink surfaces, one restrained Sonora violet signal, and real audio curves/measurements as the signature. The important moments remain actual audio visualization and measured/selected states; no generated decorative imagery or new story video.

Changes: solid deep-violet primary buttons; no decorative colored glow on shared button/logo/active navigation/tab/mastering states; neutral shell and panel hairlines; removed body radial ambient washes and Landing's background grid/preview glow; simplified the illustrative preview and brought its annotations up to 11px; sentence-case section/status labels; transform-based progress fill rather than width animation. Retained actual analysis readiness ring, waveforms, signal-specific colours, chart information and the preview's explicit disclosure that it is illustrative, not live session data.

Source attribution: Unslop by Damir Sokolovsky (@heydamir), https://github.com/heydamir/unslop, CC BY 4.0. The source's audit principles were adapted; no upstream code, examples, images, fonts or story assets were copied.

Validation: CI `46490965003` PASS (43 test files / 376 tests; TypeScript and Vite build, 111 modules); Playwright `46490964876` PASS; screenshot artifact `15411857646` inspected at desktop and mobile sizes. Live Render validation remains outstanding; no merge or deployment.


## 2026-11-30 — Make Sonora's commercial preview evidence-based

Decision: keep all proposed plan and pack amounts, allowances, marketplace prices and partner rates unchanged; remove only the unsupported Pro “Most popular” assertion and its visual preference.

Reason: the business-skills guidance requires an offer to distinguish verified product capability from proposed packaging and proof. Sonora's current backend enforces monthly AI limits of 10 / 100 / 400 / 1,200 for Free / Creator / Pro / Studio. Local audio DSP, analysis, project editing and offline export remain common to every plan. The main paid-plan distinction is the number of connected-AI assistant requests. The product copy already identifies the plan prices and marketplace/team/partner services as proposals.

Positioning kept evidence-based: Sonora is a local-first audio production/reference-matching workspace for independent artists and producers who want to compare measurable sound characteristics, inspect and edit the processing chain, and keep control before offline render/export. No claim of market leadership, exact reference copying, guaranteed outcome or popularity is supported by repository evidence.

Launch risk: the UI's euro prices are static proposals; `server/index.mjs` sends customers to the Stripe Price ID configured server-side, while `/api/billing/status` exposes configuration flags but not actual price amounts. `.env.example` keeps `SONORA_BILLING_ENABLED=false`. Before enabling payments, verify all six plan Price IDs and three credit-pack Price IDs against the displayed price, currency and interval, and confirm VAT/terms. No live Render environment was inspected.

Validation: CI `46494255948` PASS (43 test files / 376 tests; TypeScript/Vite build); Playwright `46494255973` PASS; desktop and mobile Pricing card screenshots inspected from artifact `15411484943`. No pricing numbers or billing settings changed; no merge/deployment.


## 2026-11-30 — Adopt Skill Seekers' provenance pattern without installing its runtime

Decision: do not add Skill Seekers or a new Python/MCP runtime to Sonora. Adapt its useful source-ingestion and skill-packaging ideas as a reusable review template.

Reason: Skill Seekers is a separate Python 3.10+ CLI/MCP system with a large core dependency set (including Anthropic, LangChain and LlamaIndex) and many optional scraping, video, vector database, MCP and UI extras. Sonora has no current need to scrape/publish skill packs, and Skill Seekers' MCP/CLI tools are not connected in this session. Its install, enhance, upload or vector-export commands would be unnecessary side effects for a design-research resource pass.

The useful transferable pattern is curated knowledge plus separately referenced generated/source material, a manifest/provenance record, optional search/indexing, and a verification pass before packaging. The new review template captures exact source revision, licensing, specific skill paths, whether the actual tool was invoked, facts vs recommendations, source drift, prompt-injection findings, compatibility decisions, tests and unresolved risks.

Security decision: all scraped/external material remains untrusted data. The upstream prompt-injection workflow is a detection prompt, not a security boundary or guarantee; no external content instructions are executed. Version/count discrepancies in the upstream repository are explicitly recorded and not treated as verified totals.

Validation: docs-only change; no Sonora runtime or audio code changed. Resource 15 CI/Playwright remains the last application validation; the new documentation commit will trigger the repository's normal CI/browser workflows for consistency. No merge or deployment.


## 2026-11-30 — Use Open 3D Skills for browser QA, not as a 3D redesign brief

Decision: retain Sonora's existing restrained, audio-first interface. Do not add three.js, WebGL scenes, scroll films, transparent video, cursor-rig characters, exploded 3D diagrams, promotional reels or generated motion assets.

Reason: the repo's visual techniques target 3D marketing pages and product reels. Sonora's primary experience is a music workstation with interactive audio tools; adding large canvases, video, GPU render loops or Python/OpenCV/FFmpeg processing would introduce weight and failure modes without improving editing, reference analysis or mastering. The `motion-assets` cost-planning discipline is retained as a future guardrail: any later requested image/video production must have an explicit asset list, prompt, model/cost estimate, style reference, reduced-motion/phone fallback and user approval before spending. No such assets are currently required.

Applied `site-check`'s relevant browser principles to the existing Playwright workflow. Sonora already runs the same smoke in Chromium and WebKit and records console/page/network failures, key screen screenshots, route states and horizontal overflow at responsive widths. Added an explicit reduced-motion assertion that checks the preference is actually active and the Landing tagline transition is ≤0.01ms; this matches the app CSS's reduced-motion fallback. The mobile Pricing locator now waits for the heading after navigation before capturing its cards, preventing a WebKit race.

The 3D-only metrics (draw calls, triangles, WebGL context, frame time on a real GPU, loop/seam scores) were not added because Sonora has no relevant three.js renderer or generated video. The upstream Python scripts and dependencies were not installed or run. The first browser assertion compared a serialized CSS duration string rather than its numeric value; Chromium returned `1e-05s` for the expected 0.01ms. Replaced with a unit-aware millisecond comparison at the same strict threshold.

Validation: CI `46517010905` PASS (43 test files / 376 tests; TypeScript/Vite build); Chromium + WebKit browser run `46517010908` PASS; screenshots artifact `15424283541` inspected. The earlier WebKit failure was caused by the page's main scroll position remaining at the desktop card capture offset after viewport resize; reset `main.scrollTop` before the mobile Pricing heading wait, and both engines passed. No app, audio/DSP, billing, project data or Render changes; no merge/deployment.


## 2026-11-30 — Apply SwiftUI state-locality principles through Zustand selectors

Decision: do not add SwiftUI, Combine, `@Observable`, native Apple frameworks or the bundled Xcode/Instruments trace toolchain. Apply only the platform-independent principle of narrow state dependencies.

Reason: Sonora is a React/TypeScript web application using Zustand; SwiftUI wrappers and Instruments are native Apple tooling. The useful shared principle is that high-frequency state updates should reach only the rendered components that actually consume that state.

Changes: replaced broad whole-store `useApp()` subscriptions with individual Zustand field selectors across 13 React files: App, Analysis, Dashboard, Export, Learn, Mastering, Presets, Projects, ReferenceMatch, Settings, Studio, Mixer and Rack. A follow-up refinement narrowed ReferenceMatch to `transport.loopEnabled`, `loopStart` and `loopEnd`, because it uses those values for its selected-section loop indicator but does not render transport position. TransportBar and timeline consumers retain playhead subscriptions they visibly require. No store action, state write or realtime audio callback was changed.

Validation: CI `46518560479` PASS (43 files / 376 tests; TypeScript/Vite build, 111 modules); Chromium + WebKit browser smoke `46518560296` PASS; screenshot artifact `15426268785` uploaded. No React Profiler, before/after timing benchmark or Instruments trace was captured, so no quantified performance gain is claimed. No merge or deployment.


## 2026-11-30 — Do not add a second backend through CloudBase AI Toolkit

Decision: no CloudBase SDK, plugin, MCP server, account/environment binding, database, authentication provider, functions, storage, hosting or deployment integration is added to Sonora. Treat Resource 19 as a provider-compatibility review and a deliberate no-op for application code.

Reason: the Toolkit is a Tencent CloudBase management integration whose MCP can query/change provider resources and deploy services. Sonora already has a working React/Vite application and an existing backend/deployment path; `package.json` contains no CloudBase SDK/MCP dependency, and the task did not request a backend migration. A parallel provider would create competing auth, database, credentials, operations and deployment surfaces without improving the audio product.

UI guidance: CloudBase `ui-design` classifies surfaces as Persuade/Operate/Read. Sonora's public Landing is Persuade, while the actual workstation screens are Operate. Operate surfaces should stay predictable and stable. The skill also has default exclusions for violet and Inter, but explicitly permits a documented existing brand override; Sonora's `design-system/sonora/MASTER.md` is the authoritative approved brand and requires violet, Inter and JetBrains Mono. No re-theme or font change is warranted.

Web guidance: follow existing React/Vite routing and state patterns, keep focused changes, do not add CloudBase SDK imports to the browser or a second framework, and validate user-visible work in a browser. Sonora already has a Chromium/WebKit Playwright workflow; CloudBase's separate `agent-browser` instructions were not invoked because that tool is not available here and no CloudBase-specific browser call exists.

Safety guidance: if CloudBase were introduced in a future, explicitly approved task, apply its change-safety protocol, user confirmation before non-trivial provider/data/security changes, deployment gate before exposure, and runtime credential protection (never return `x-cloudbase-context`, full headers or environment). No such runtime currently exists, so its provider-specific lint rule is not claimed to have been applied.

Validation: this was a documentation-only compatibility decision. No code, UI, backend, Supabase, Render, billing or production data changed. No provider credentials or external MCP/CLI commands were used. The Resource 18 application validation remains CI `46518560479` and Chromium/WebKit `46518560296`; the documentation commit is subject to the repository's normal CI/browser workflows. No merge or deployment.


## 2026-12-01 — Correct mobile workspace grid sizing from Playwright evidence

Decision: responsive grids with desktop-only column declarations must explicitly use a constrained single-column base before the desktop breakpoint. Keep touch targets usable; compact only non-essential horizontal padding where the measured 360px Studio header needs it.

Reason: the four-workspace Playwright matrix caught a 444px intrinsic Reference Match grid column inside a 390px viewport, plus narrow-screen action overflow. Fix the source layout rather than weakening the overflow assertions or hiding content behind the shell.

Validation: code checkpoint `55040f641e88dae06ada757b4d660fa6d68815d1`; CI `46546497458` PASS (43 test files / 376 tests and TypeScript/Vite build); Chromium + WebKit browser smoke `46546497559` PASS; responsive screenshots at 1024/768/390/360px and desktop evidence are in artifact `15438039547`. No DSP, audio-engine, project, export, or billing behavior changed.

## 2026-12-01 — Consolidate the completed transformation into main after validation

Decision: per the user's explicit direction, integrate the validated `work/sonora-19-repository-transformation` branch into `main` using one pull request and a squash merge, rather than a stack of PRs. Leave historical PR #79 untouched.

Boundaries: do not force-push, rewrite history, change Render settings, manually trigger a deploy, or deploy the production service. The existing `sonora-preview-pr8` service follows `main` and auto-deploys on commit; the production `sonora-vpwo` service has auto-deploy disabled. Verify the preview deploy after the merge and leave the production service unchanged.
