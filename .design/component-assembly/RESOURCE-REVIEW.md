# Component assembly resource review

Date: 2026-11-30
Resource 9: `ancoleman/ai-design-components`
Exact skill: `skills/assembling-components/SKILL.md`
Upstream license: MIT (root `LICENSE` inspected; notice requires preservation if substantial portions are copied).
Sonora target: React component composition, CSS/Tailwind token integration, entry-point/import integrity.

## Actual upstream resources inspected

- Root `README.md` and `LICENSE`.
- `skills/assembling-components/SKILL.md`.
- `skills/assembling-components/outputs.yaml`.
- `references/library-context.md`.
- `references/react-vite-template.md`.
- `references/token-validation-rules.md`.
- `scripts/validate_tokens.py`.
- `scripts/check_imports.py`.
- `scripts/generate_exports.py`.

No external installer was run. No dependency or catalogue was installed. Script sources were inspected, but the upstream scripts were not executed against Sonora because this GitHub-only session has no checked-out local workspace.

## Sonora source inspected

- `src/main.tsx`: React 18 entry point, one App mount, and one global `index.css` import.
- `src/index.css`: current Sonora CSS custom properties, base styles, motion and reduced-motion behavior.
- `tailwind.config.js`: matching Sonora palette, fonts, radii, shadows and utility tokens.
- `src/ui/Primitives.tsx`: shared Button, Panel, Toggle, Select and other typed reusable controls.
- `src/ui/Icon.tsx`: shared typed SVG icon primitive.
- `src/ui/viz.tsx`: shared visualization components and meter subscription hook.
- `src/screens/Projects.tsx`, `Dashboard.tsx`, `Studio.tsx`, `ReferenceMatch.tsx`, `Mastering.tsx`, `Export.tsx`: screens directly consume the existing shared UI modules.
- `package.json`, `tsconfig.json`, `vite.config.ts`, `postcss.config.js`: existing React/Vite/TypeScript/Tailwind setup and scripts.

## Findings and adaptation

1. **Framework match:** Sonora already uses React 18 + TypeScript + Vite + Tailwind. The upstream template describes the same general stack but is a new-project scaffold, not an upgrade Sonora needs.
2. **Single source of truth:** Sonora's `src/index.css` is the current stylesheet/token foundation and `tailwind.config.js` mirrors its values for utility classes. Do not add a parallel `tokens.css` / `globals.css` pair.
3. **Theme provider:** The upstream `outputs.yaml` mandates a light/dark/system ThemeProvider and `data-theme`/localStorage. Sonora's active MASTER direction is a focused dark audio workstation; a new theme switch/persistence model is outside the product requirement and would add complexity.
4. **Existing assembly:** Screens consistently reuse `Primitives.tsx`, `Icon.tsx` and `viz.tsx`. This is already a coherent component composition system. Keep domain logic and audio state in their current modules.
5. **Barrel exports:** Most UI imports are explicit and readable. The upstream generator emits barrel files from regex-parsed TSX exports and may create unnecessary indirection. There is no demonstrated missing import or duplication bug that requires generated barrels.
6. **Token validator mismatch:** `validate_tokens.py` scans CSS files only and applies the upstream library's own token naming examples. It does not scan Tailwind class values in TSX, where much of Sonora's styling lives. Running it as an unmodified quality gate would produce incomplete/misleading coverage and could encourage false token migrations.
7. **Import checker mismatch:** `check_imports.py` expects literal `tokens.css` imports and a ThemeProvider in entry files, and treats multiple TSX files in a directory as needing an index barrel. Those are assumptions of the upstream scaffold, not requirements for Sonora's current architecture.
8. **Architecture decision:** Keep direct imports, the current entry point, the dark design system and existing primitives. Do not add Context, aliases, providers, barrels or dependencies merely to conform to a template.

## Result

The transferable guidance is to preserve one token source of truth, use shared typed primitives, keep screen/domain imports explicit, and validate only architecture that the product actually uses.

No production code change is justified by this resource. The requested incompatibility rationale and adaptation are documented; this is a deliberate no-op integration, not a skipped resource.

**Status: inspected and reconciled; no production code added by design.** No new tests/build are claimed because source code and dependencies were not changed.
