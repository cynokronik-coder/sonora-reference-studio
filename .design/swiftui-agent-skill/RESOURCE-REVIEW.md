# Resource 18 — SwiftUI Agent Skill: portable state and rendering principles

Date: 2026-11-30  
Repository: [AvdLee/SwiftUI-Agent-Skill](https://github.com/AvdLee/SwiftUI-Agent-Skill)  
Inspected snapshot: `main@62bd760f005093d1e2e4de5db156e456a5f96400`  
License: MIT (root `LICENSE` inspected; copyright Antoine van der Lee, 2026).

## Exact upstream material read

- `README.md`, `AGENTS.md`, `INSTALLATION.md`, root `LICENSE`.
- `skills/swiftui-expert-skill/SKILL.md` — primary skill entrypoint and task workflow.
- References: `state-management.md`, `view-structure.md`, `performance-patterns.md`, `focus-patterns.md`, `accessibility-patterns.md`, `animation-basics.md`, `animation-transitions.md`, `layout-best-practices.md`, `latest-apis.md`, `trace-analysis.md`, `trace-recording.md`.
- Maintenance skill: `.agents/skills/update-swiftui-apis/SKILL.md` and `.agents/skills/update-swiftui-apis/references/scan-manifest.md`.

The repository has two skill entrypoints: the primary SwiftUI expert skill and a maintenance skill that updates Apple's SwiftUI API reference via Sosumi MCP.

## Applicability

The source is explicitly SwiftUI-focused. The following are not applicable to Sonora's React 18/Vite/TypeScript/Zustand browser app and were not imported:
- SwiftUI property wrappers/macros (`@State`, `@Binding`, `@Observable`, `@FocusState`), SwiftUI view identity/diffing and navigation APIs;
- iOS/macOS version-gated APIs, Liquid Glass, Swift Charts, SwiftData, AppKit/UIKit bridge patterns;
- Xcode `xctrace`, Instruments parser/recorder scripts and system/device trace workflows;
- the Apple API update maintenance skill, which requires Sosumi MCP tools not available in this session.

No Swift code, package, plugin, MCP server, script or new dependency was installed. No Apple API scan, Xcode build, Instruments recording or `.trace` analysis was performed.

## Portable principles

The source's platform-independent guidance is useful as a review lens:
1. Keep state near the smallest UI region that needs it.
2. Pass or subscribe to only the values a component actually consumes.
3. Watch update fan-out from frequently changing values.
4. Keep hot-path callbacks and render work small.
5. Extract independent stateful/expensive UI regions when it provides a genuine invalidation boundary, but do not perform broad architectural refactors without evidence.
6. Prefer semantic controls, explicit focus restoration, keyboard behavior and accessible labels.
7. Scope animations to the values that need them and respect reduced-motion preferences.
8. Treat performance recommendations as hypotheses until measured.

These principles fit Sonora's existing Zustand selectors, local component state, focus-managed navigation and reduced-motion CSS. They do not imply converting the app to an MVVM architecture or importing SwiftUI abstractions.

## Sonora source audit and applied change

### Existing strengths retained

- `src/App.tsx`, Dashboard, Projects, Mastering, Analysis, Export, Settings and other screens already use narrow Zustand selectors rather than reading the complete store.
- Studio uses narrow selectors, local `useState` for workspace/assistant interactions, `useRef` for pointer state, `useMemo` for derived UI data and a `ResizeObserver` with cleanup for assistant-window bounds.
- Reference Match keeps transient excluded-proposal and audition-meter values local to the screen.
- TopNavigation uses local menu state, refs, effects with cleanup, initial focus and keyboard/focus restoration.
- High-frequency meter snapshots are kept outside the global Zustand store and consumed via the existing meter hook rather than dispatching meter updates through the entire app store.
- The global CSS includes `prefers-reduced-motion`; the Playwright suite verifies that preference in Chromium and WebKit.

### Narrow dependency issue found

`src/state/store.ts` receives realtime position updates and replaces `transport` with a new object containing the latest `position`. Reference Match selected that complete object, but only used three loop-related fields to determine whether the selected analysis section is being looped.

That means playback playhead ticks could invalidate the Reference Match screen even though that screen did not consume the changing position value.

### Change applied

In `src/screens/ReferenceMatch.tsx`, replaced:
```ts
const transport = useApp((state) => state.transport);
```

with:
```ts
const loopEnabled = useApp((state) => state.transport.loopEnabled);
const loopStart = useApp((state) => state.transport.loopStart);
const loopEnd = useApp((state) => state.transport.loopEnd);
```

The `selectedSectionLoopActive` derivation now reads these three primitive selections. Zustand's selector equality therefore ignores an update to `transport.position` when the loop fields are unchanged. The loop indicator still updates when loop enabled/start/end values change.

This is the smallest source-grounded correction; no broader store or screen refactor was justified.

## Preservation contract

- No changes to AudioWorklet, realtime transport callbacks, sample timing, DSP algorithms, processor parameter ranges, project data schema, loop state, A/B audition behavior or offline render/export.
- No changes to UI copy/layout, routes, billing or Render configuration.
- No new dependencies, Swift/Apple source, Xcode command line tools, MCP, plugins or scripts.
- No change to Zustand store shape or transport actions; only the Reference Match subscription granularity changed.

## Tool and profiling status

- The upstream maintenance skill `update-swiftui-apis` requires the Sosumi MCP methods `searchAppleDocumentation`, `fetchAppleDocumentation` and optional WWDC transcript retrieval. These tools were not available, so no current Apple API scan is claimed.
- The Instruments recorder/parser requires Xcode's `xctrace` and an Apple device/host target. No such trace was requested or recorded; no `.trace` input was available.
- No React Profiler/FPS/latency benchmarking was performed. The expected benefit is an inferred reduction in unrelated Zustand invalidations from the exact selector dependency graph, not a measured performance improvement.

## Validation

Code commit: `5159bff590f371851f18f201afd09d3975769ebd`

- **Sonora CI:** run `46518560479` — PASS. API syntax; 43 test files / 376 tests; TypeScript and Vite production build.
- **Playwright Chromium + WebKit:** run `46518560296` — PASS in both engines, full existing smoke suite.
- **Screenshot artifact:** `15426268785` uploaded for the successful cross-browser run. The change is behavior/state-subscription-only; no new visual baseline was needed.
- **Live Render:** not available; CI browser results are not Render-preview verification.

**Status: Resource 18 complete. No merge, Render change or deployment.**
