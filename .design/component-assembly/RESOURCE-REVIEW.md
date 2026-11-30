# Component assembly resource review

Date: 2026-11-30
Resource: `ancoleman/ai-design-components`
Exact skill: `skills/assembling-components/SKILL.md`
License: MIT (upstream LICENSE inspected)
Sonora target: shared React component system, design-token integration and app entry-point wiring.

## Upstream material inspected

- `skills/assembling-components/SKILL.md`
- `skills/assembling-components/outputs.yaml`
- `references/library-context.md`
- `references/react-vite-template.md`
- `references/token-validation-rules.md`
- `scripts/validate_tokens.py`
- `scripts/check_imports.py`
- `scripts/generate_exports.py`
- Upstream `LICENSE` and `README.md`

The scripts were read, not executed: this session has GitHub source access but no checked-out local working tree/runtime for running them against Sonora. Do not record script execution or a local test/build as completed.

## Sonora source inspected

- `src/main.tsx`
- `src/index.css`
- `tailwind.config.js`
- `src/ui/Primitives.tsx`
- `src/ui/Icon.tsx`
- `package.json`

## Findings and adaptation

1. **Framework and entry point already fit.** Sonora uses React 18, TypeScript, Vite and Tailwind. `src/main.tsx` mounts the existing App and imports the single global stylesheet; no project scaffold or dependency is needed.
2. **The token source is already established.** `src/index.css` defines the Sonora CSS custom properties and global rules; `tailwind.config.js` exposes the same Sonora palette, type families, radii and shadows. Creating a second `tokens.css` would duplicate the source of truth.
3. **A separate ThemeProvider is not justified.** Sonora's product direction is a deliberately dark audio-workstation interface. Adding the upstream light/dark/system provider would expand behavior and persistence without a product requirement.
4. **Shared components already exist.** `src/ui/Primitives.tsx` contains reusable controls and layout primitives; `src/ui/Icon.tsx` contains the typed SVG icon system. Keep these as the composition foundation.
5. **Do not generate barrel files by default.** Sonora uses direct imports. The upstream generator assumes directory-level TSX exports and uses regex-based export discovery; introducing generated `index.ts` files would add indirection without fixing a demonstrated import issue.
6. **The upstream token validator is not drop-in compatible.** It scans CSS files only (not Tailwind utility classes in TSX), expects another library's token names, and treats common hex/rgb values as violations. It cannot provide a reliable Sonora token audit without adaptation.
7. **The upstream import checker is not a suitable Sonora gate unchanged.** It requires a literal `tokens.css` import and `ThemeProvider`, and reports missing barrels for directories with multiple TSX files. Those assumptions do not match Sonora's intentional single-sheet dark theme and direct-import architecture.

## Decision

Apply the transferable assembly principles: one token source of truth, validated existing imports, reuse existing primitives, and no new provider/framework without a product requirement.

Do not copy the upstream scaffolding, add its scripts unchanged, generate barrel exports, or introduce a ThemeProvider. No application source or dependency changes are justified by this resource.

**Status: inspected and adapted; no production code added by design.** Local script execution, TypeScript/build checks and test execution were not available in this session and are not claimed.
