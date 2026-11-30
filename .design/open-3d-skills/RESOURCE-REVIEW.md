# Resource 17 — Open 3D Skills: motion and browser-check methodology

Date: 2026-11-30  
Repository: [Moh4696/open-3d-skills](https://github.com/Moh4696/open-3d-skills)  
Inspected snapshot: `main@abb53d2322de84e18c644c4fb43bbddd2cb6ca7e` (2026-11-30)  
License: MIT (root `LICENSE` inspected; copyright exploraX, 2026).

## Source structure and provenance

The repository README badge/table and recursive tree list **nine** skills:
1. `threejs-scene`
2. `scroll-film`
3. `motion-assets`
4. `alpha-cutout`
5. `cursor-rig`
6. `exploded-view`
7. `render-reel`
8. `site-check`
9. `frame-capture`

The GitHub repository description still says “Eight agent skills”. The source tree and README were treated as the current evidence; the stale metadata description was not repeated.

All nine `SKILL.md` files were enumerated/read. The two most relevant skills — `motion-assets` and `site-check` — were read in detail with their supporting scripts:
- `skills/motion-assets/scripts/loop_check.py`
- `skills/motion-assets/scripts/paste_back.py`
- `skills/site-check/scripts/check.py`
- `skills/site-check/scripts/serve.py`

The instructions and tooling for `frame-capture`, `threejs-scene`, `scroll-film`, `render-reel`, `alpha-cutout`, `cursor-rig` and `exploded-view` were reviewed to decide whether they fit Sonora.

## Product-fit decision

Sonora is an audio workstation/reference-matching application, not a cinematic 3D marketing site. It needs reliable audio controls, clear mixing/mastering information, predictable transitions, a responsive workspace and stable performance. Adding 3D hero scenes, scroll-scrubbed films, transparent character video, cursor-following portraits, exploded diagrams or render reels would introduce visual weight, WebGL/media loading and more browser/runtime failure paths without improving the core music workflow.

Therefore:
- No three.js, Three.js starter, WebGL canvas, scroll-film engine, transparent video, cursor rig, exploded model, render reel or generated AI motion asset was added.
- No new Python, Playwright, Pillow, NumPy, OpenCV, ffmpeg or npm dependency was installed for these skills.
- No upstream script was copied or executed. The source scripts were inspected only.
- No image/video generation was requested or purchased; no model, prompt, job, or asset cost was incurred.

The upstream `motion-assets` budget discipline is retained as a future guardrail: before any user-approved generation, specify each asset's role, size/aspect, exact prompt, style reference, chosen model, estimated cost, reduced-motion/phone fallback and reproducibility log. Obtain approval before any paid generation. No asset plan is currently warranted for Sonora.

## What was useful from site-check

The site-check skill asks for browser evidence across:
- Chromium and WebKit (Safari engine);
- desktop/tablet/phone dimensions;
- every meaningful state and scroll position;
- page/console errors and failed requests;
- horizontal overflow and blank canvases;
- reduced-motion behavior;
- screenshots/contact sheet alongside performance metrics.

Sonora already has a project-local Playwright smoke runner and a GitHub Actions workflow that runs the same script in **both Chromium and WebKit**. The script already:
- records uncaught page errors, app-origin console errors and failed app-origin requests;
- checks horizontal overflow at responsive widths;
- captures key Landing, Dashboard, Projects, Studio, Reference Match, Mastering, Export, Analysis, Settings and Pricing states;
- validates keyboard focus, touch targets, route behavior and form/navigation interactions;
- opens a second page with `prefers-reduced-motion: reduce` to validate the Landing tagline's immediate reveal.

The remaining useful gap was to prove that reduced motion was actually emulated and that the visual transition duration obeyed the preference. Added this regression check to `scripts/browser-smoke.mjs`:
- asserts `matchMedia('(prefers-reduced-motion: reduce)').matches === true`;
- reads the computed transition duration on a Landing tagline word;
- converts the browser-serialized values to milliseconds and asserts a maximum of **0.01 ms**.

This matches the global CSS reduced-motion rule in `src/index.css`, rather than demanding a literal `0s` string. Chromium serializes 0.01ms as `1e-05s`, which is numerically equivalent. The first assertion incorrectly compared the literal string; the test was corrected to parse units in commit `0c9b722`.

## WebKit Pricing screenshot synchronization

The previous Resource 15 test added separate desktop/mobile Pricing-card screenshots. A first WebKit run showed that the mobile path could locate the cards before React had finished rendering after `page.goto(...#plans)`. The test now waits for the visible “Straightforward plans” heading before resolving the article locator (`f9a8499`). No Monetization UI or behavior changed.

## Scope of non-applicable checks

The site-check script's frame time, draw calls, triangle count, WebGL context and blank-WebGL-canvas probes are specific to 3D/WebGL pages. Sonora has no three.js renderer exposed through `window.__app.renderer`; adding a fake renderer probe or a second Python Playwright stack would provide no meaningful signal. Audio performance/latency must instead be measured through the existing WebAudio/DSP regression and audio-specific tooling, not inferred from headless page FPS.

The frame-capture virtual clock was also not used: a deterministic marketing video was not requested, and overriding browser time/requestAnimationFrame is not an appropriate substitute for testing real-time audio playback or latency.

## Sonora changes and preservation

Only browser-test/workflow files changed for this resource. The app code, styling, routes, state, audio engine, DSP algorithms, project data, export behavior, pricing/billing, fonts, assets and Render configuration remain unchanged. The test/workflow commits:
- `f9a8499` — wait for Pricing heading after mobile navigation;
- `ee1a911` — initial reduced-motion assertion;
- `0c9b722` — unit-aware 0.01ms reduced-motion assertion;
- `bef31be` — install and run Chromium before installing WebKit, avoiding a long combined browser-download step;
- `2a9832f` — explicitly reset `main.scrollTop = 0` before the mobile Pricing heading wait; WebKit had preserved the desktop card scroll position across viewport resize.

The existing browser workflow is the only browser runtime used. No new packages or upstream tool scripts were installed.

## Validation

- **CI:** run `46517010905` — PASS. 43 test files, 376 tests; API syntax, TypeScript and Vite production build passed.
- **Chromium:** run `46517010908` — PASS; complete existing smoke suite, including reduced-motion, pricing and responsive assertions.
- **WebKit:** run `46517010908` — PASS; same complete smoke suite. The first run failed because WebKit retained the desktop `main` scroll position after resizing to mobile. Added explicit scroll reset before resolving the mobile Pricing heading; the final WebKit run passed.
- **Screenshot artifact:** `15424283541` downloaded and inspected. WebKit Pricing card screenshot at 1440×1000 shows four aligned cards and equal treatment; mobile 390×844 shows the Free card in the one-column stack with readable price, credit allowance, feature list and CTA. Chromium and WebKit artifact folders include the rest of the route/screenshots and mobile/touch evidence.
- **Live Render:** not available; CI browser captures are not Render-preview evidence.

**Status: Resource 17 complete as a methodology-only adaptation. No merge, Render change or deployment.**
