# Resource 14 — Unslop anti-slop refinement

Date: 2026-11-30  
Source: [Unslop by Damir Sokolovsky (@heydamir)](https://github.com/heydamir/unslop)  
License: **CC BY 4.0** (root LICENSE inspected). This review credits the source and adapts its audit method. No upstream source code, examples, reference images, fonts or story assets were copied.

## Direction

1. **Product:** a browser-first audio production workspace for independent artists and producers, built around reference comparison and editable mixing/mastering decisions.
2. **Character:** exact, musical, measured.
3. **World:** a quiet technical control room: graphite and ink surfaces, a restrained Sonora violet signal, and no ambient spectacle.
4. **Moments:** actual waveforms and measurements, plus one clear selected/active state where the artist is making a decision.
5. **Signature:** the real audio curve or measured comparison, not decorative metrics or an invented visualization.

## Scope and pre-flight

Read the upstream `SKILL.md`, `references/tokens.md`, `references/visuals.md`, `references/effects.md`, `references/signs.md`, `references/rtl.md` and `references/refs.md`. Also inspected upstream asset/script organization to understand the optional story-video path.

Sonora already has a coherent, locked system at `design-system/sonora/MASTER.md`: Inter for interface copy, JetBrains Mono for technical values, the existing dark ink surfaces and violet accent. The right classification is **light slop**, not a full redesign. Preserve the palette, font families, page order, routes, components, navigation model, product copy and real measurements.

The signs found in the reviewed screens/components were:
- Repeated violet gradients in shared primary buttons, selection underlines, brand tiles and account controls.
- Colored drop-glows on selected buttons/tabs/nav/processor cards and brand marks.
- Purple radial washes behind the app shell and a blurred wash behind the Landing product preview.
- A low-opacity background grid on the Landing page that did not communicate product data.
- Tiny all-caps/tracked labels in the navigation and technical states.
- Landing preview annotations below 11px on desktop/mobile.
- A shared progress fill animated by changing width instead of a transform.

## Applied passes

### 1. Spacing and composition
Kept the current app/marketing page sections and order. The dense Landing product preview retains its two-column desktop and stacked mobile behavior; its small annotations were enlarged rather than scaling the preview down.

### 2. Colour and surfaces
- Shared primary Button is now a solid deep Sonora violet `#7545EA`, with a darker hover `#6A3BD3`. White text contrast against the primary fill is 5.53:1.
- Removed the purple-to-purple gradient and glow shadow from the primary shared button.
- Removed the colored glow from active IconButton/Tabs, the global selected-nav state, selected Studio navigation/tool states, and selected Mastering preset cards. The selected background/border/text remain, so active state is still clear.
- Flattened TopNavigation/Studio brand tiles and account buttons into restrained surfaces with hairline borders.
- Replaced body-level purple radial washes with a faint neutral surface tint. Reduced the panel shadow token to its inset hairline; depth now comes from the existing surface steps and borders.
- Preserved functional status colours, readiness indicators and actual measured chart distinctions.

### 3. Icons and marks
Kept the existing typed icon family and semantic controls. Removed glow/gradient treatments from logo and account mark surfaces; no emoji icon set or new icon package was added.

### 4. Copy and labels
- Top-navigation brand descriptor, menu labels, shared section-label styling, Reference Match readiness/additional-reference/DSP-budget labels and Mastering empty/stale statuses use sentence case and readable sizes.
- Shared badges increased from 10px with tracked lettering to 11px without tracking.
- Existing product claims, feature explanations, route names and warnings were retained.

### 5. Type
- Shared `.section-label` is now 12px Inter, weight 500, with no tracking or forced uppercase.
- The Landing illustrative preview's technical labels, processor names, legend and disclosure are at least 11px.
- The disclosure “A visual example of the workflow — not a reading from a live session” remains visible and explicit.

### 6. Layout and details
- Kept the Sonora app shell and existing Landing layout.
- Removed the decorative fixed grid from the Landing page and its blurred preview wash; retained the actual product-preview composition.
- Replaced the Landing preview's single series from a gradient bar treatment with one accent fill. It remains explicitly illustrative.
- Kept the real conic analysis-readiness ring in Reference Match and real audio waveforms/signal colours; they communicate actual state or measurement and are not decorative filler.

### 7. Motion
- Shared `ProgressBar` fill now scales with `transform: scaleX(...)` and `transition-transform`, rather than animating width.
- Landing primary actions no longer lift on hover; they use a simple colour transition.
- Kept the existing purposeful text reveal and functional menu/flyout transitions; no story video was requested or created.

## Files changed

- `src/ui/Primitives.tsx`
- `src/ui/TopNavigation.tsx`
- `src/screens/Studio.tsx`
- `src/screens/Landing.tsx`
- `src/screens/ReferenceMatch.tsx`
- `src/screens/Mastering.tsx`
- `src/index.css`
- `scripts/browser-smoke.mjs`

No new package, font, visual asset, framework, animation library or copied upstream code. No DSP, audio engine, processing parameter, project model, export or billing behavior changed.

## Validation

Final code commit: `6950cb90c7829eacc91d15e3936d50d557ebd133`  
Visual-polish commit: `5015de35aa62940af2cc05b347d48ca2239b5ebb`

- **Sonora CI:** run `46490965003` — PASS. 43 test files, 376 tests; TypeScript compilation and Vite production build passed (111 modules transformed; 2.62s).
- **Playwright Chromium browser smoke:** run `46490964876` — PASS. Includes primary-action solid-surface/no-glow checks, Landing preview-disclosure readability, responsive overflow/touch targets and the existing app route/interaction smoke.
- **Screenshot artifact:** `15411857646` — downloaded and self-reviewed. Includes Landing desktop 1440/tablet 768/mobile 390 and mobile 360, Dashboard desktop/tablet/mobile, Studio, Reference Match, Mastering, Export, Analysis, Settings and Projects/tour/touch states. The app structure remains stable; the Landing and Dashboard retain their main actions and reading order.

The first browser attempt on `5015de3` failed because the “Illustrative view” caption remained at 10px while the new readability assertion required at least 11px. The caption was raised to 11px in `6950cb9`; the final full browser smoke passed.

## Limitations

- No live branch-specific Render preview or connected interactive browser extension was available. These are GitHub Actions Playwright/Chromium captures, not live Render verification.
- Screenshots were self-reviewed; no independent visual-review sub-agent was available.
- This is a scoped light-slop pass, not a claim that every Sonora page has undergone all nine Unslop passes. Deeper responsive reviews of Studio/Reference/Mastering/Export and live Render QA remain in the broader program.
- No story video was created because it was not requested.

No merge into `main`, no Render setting change and no deployment.
