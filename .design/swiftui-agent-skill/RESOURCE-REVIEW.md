# Resource 18 — SwiftUI Agent Skill: state locality applied to React/Zustand

Date: 2026-11-30  
Repository: [AvdLee/SwiftUI-Agent-Skill](https://github.com/AvdLee/SwiftUI-Agent-Skill)  
Inspected snapshot: `main@62bd760f005093d1e2e4de5db156e456a5f96400`  
License: MIT (root `LICENSE` inspected).

## Exact upstream material read

Read the root `README.md`, `AGENTS.md`, `INSTALLATION.md`, the full primary `skills/swiftui-expert-skill/SKILL.md`, and the references covering state management, view structure/identity, performance, focus, accessibility, animation basics/transitions, layout, latest APIs, and Instruments trace analysis/recording. Also inspected the maintenance skill `.agents/skills/update-swiftui-apis/SKILL.md` and its scan manifest.

## Applicability and exclusions

The upstream skill is specifically for SwiftUI/iOS/macOS. Its `@State`, `@Binding`, `@Observable`, `@FocusState`, SwiftUI view identity, Apple navigation/Charts APIs, Liquid Glass and UIKit/AppKit interop are not directly portable to Sonora's React/TypeScript/Vite/Zustand app. The bundled Instruments recorder/parser requires Xcode's `xctrace` and an Apple host/device. No Swift code, native framework, Apple tooling, upstream script, MCP server or dependency was installed or copied.

The portable principle is to treat each rendered component as an update boundary: subscribe to only the state it reads, and keep high-frequency state updates close to the components that must display them. The skill also cautions that optimizations should be measured rather than assumed.

## Sonora finding and applied implementation

Sonora's Zustand store receives realtime transport-position updates while audio is playing. Before this pass, the React root and several screen/component entrypoints used whole-store `useApp()` subscriptions. Those consumers could be notified by unrelated changes, including frequent playhead updates.

Converted broad object subscriptions into individual Zustand field selectors in 13 files:
- `src/App.tsx`
- `src/screens/Analysis.tsx`
- `src/screens/Dashboard.tsx`
- `src/screens/Export.tsx`
- `src/screens/Learn.tsx`
- `src/screens/Mastering.tsx`
- `src/screens/Presets.tsx`
- `src/screens/Projects.tsx`
- `src/screens/ReferenceMatch.tsx`
- `src/screens/Settings.tsx`
- `src/screens/Studio.tsx`
- `src/ui/Mixer.tsx`
- `src/ui/Rack.tsx`

A follow-up refinement in `5159bff` narrows `ReferenceMatch` further: it selects only `transport.loopEnabled`, `loopStart` and `loopEnd`, which drive its selected-section loop indicator. It no longer subscribes to playhead position. Components that actually render the playhead — including the transport bar and timeline — retain the transport values they need.

These are selector-boundary changes only. They do not alter Zustand state shape, store actions, state writes, AudioWorklet/realtime callbacks, playback timing, DSP algorithms, processor parameter values, project/export behavior, UI layout or visual styling.

## Validation

- **Code commits:** `639a7e6` — narrow broad Zustand subscriptions in 13 React files; `5159bff` — narrow Reference Match transport subscription to loop fields.
- **Sonora CI:** run `46518560479` — PASS. 43 test files / 376 tests; TypeScript compilation and Vite production build (111 modules transformed).
- **Browser smoke:** run `46518560296` — PASS. Chromium and WebKit checks and screenshot upload all completed successfully.
- **Screenshot artifact:** `15426268785` uploaded. The mobile WebKit Pricing-card capture at 390×844 was inspected as a regression check; no new visual baseline was needed for these behavior-neutral selector changes.

No React Profiler session, render-count benchmark or before/after timing measurement was captured. The work is a source-grounded reduction in subscription scope, not a quantified speed or latency claim. No merge, Render configuration change or deployment.

**Status: Resource 18 complete.**
