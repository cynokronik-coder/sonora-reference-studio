# Mercury Agent Skills resource review

Date: 2026-11-30
Resource 10: `cosmicstack-labs/mercury-agent-skills`
Upstream license: MIT (root `LICENSE` inspected).
Repository README and CATALOG inspected. No Mercury CLI or full skill pack was installed.

## Individual skills inspected

- `categories/frontend/react-patterns/SKILL.md`
- `categories/frontend/responsive-design/SKILL.md`
- `categories/frontend/tailwind-css/SKILL.md`
- `categories/frontend/web-performance/SKILL.md`
- `categories/frontend/component-design-systems/SKILL.md`
- `categories/frontend/frontend-testing/SKILL.md`
- `categories/frontend/state-management/SKILL.md`

## Sonora source inspected

- `src/App.tsx`
- `src/state/store.ts`
- `src/screens/Dashboard.tsx`
- `src/screens/Studio.tsx`
- `src/screens/ReferenceMatch.tsx`
- `src/ui/Mixer.tsx`
- `src/ui/TopNavigation.tsx`
- `src/ui/Primitives.tsx`
- `src/ui/viz.tsx`
- `src/index.css`, `tailwind.config.js`, `package.json`, `vite.config.ts`

## Findings and guidance applied

### React patterns and state proximity
- Shared project/audio state is in Zustand and components select the state/actions they need.
- Temporary interaction state remains local: Studio keeps workspace, track focus, flyout and floating-assistant window state inside its screen; Mixer owns transport popover and loop-editing state.
- `Mixer.tsx` synchronizes externally changed loop values with effects and cleans up pointer/keyboard listeners when the tools popover closes.
- `viz.tsx` subscribes to realtime meter updates in a custom hook and uses a canvas effect for drawing.
- No clear duplicated-state or effect bug was established from source inspection. Do not refactor screen state into new global stores or split large screens solely to meet abstract size targets.

### Responsive design and Tailwind
- Sonora already uses Tailwind mobile-first prefixes, intrinsic sizing, grid/flex composition and touch-aware styles in its existing screens.
- Existing design-system mappings live in `tailwind.config.js`; the Sonora CSS custom properties live in `src/index.css`.
- Existing rendered evidence covers Landing at 1440/390/360px and Projects onboarding at 1280/768/375px. Full Studio, Mixer, Reference Match and Export screenshot coverage is still incomplete.
- Do not copy generic white/blue example palettes, add a second token system, install a new class helper, or reformat the whole repository. Preserve Sonora's current Tailwind v3 setup and visual identity.

### Performance
- The upstream skill explicitly recommends measuring before optimizing.
- No current LCP/INP/CLS profile, real-device measurement or per-route bundle analysis was available in this session.
- App currently imports screen modules eagerly, which is a possible code-splitting candidate, but no route-level performance profile or bundle analysis was available to establish that it is the actual bottleneck. Defer lazy-loading changes until a baseline and before/after check are available.
- Do not add image optimization tools or service-worker caching to a local-first audio app without a demonstrated asset/network problem.

### Testing
- Sonora already has Vitest and a project-local Playwright smoke workflow.
- Existing Playwright coverage is feature-scoped (landing navigation, empty Projects flow, menu behavior and responsive screenshots), not full product E2E coverage.
- Do not add Testing Library, axe, Percy, or other packages solely because the upstream examples use them. Add targeted coverage when the relevant screen and browser runtime can be exercised.

## Decision and result

The Mercury playbooks reinforce existing practices: Zustand for shared project state, local state for local interactions, effects only for external synchronization, mobile-first Tailwind, existing semantic tokens, and measured performance optimization.

No application source change was justified by the evidence available. The major outstanding gap is rendered browser review of Studio/Mixer, Reference Match and Export—not another state-management framework or design-system rewrite.

**Status: inspected and adapted; no production code change by design.** No new test/build is claimed because no application code or dependencies changed. Full-screen browser QA and performance profiling remain in the master roadmap.
