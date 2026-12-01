# Visual-first Sonora browser workflow

Status: repository configuration is ready for VS Code / GitHub Copilot. The first interactive connection requires approval in the Copilot session.

## Why two browser layers

- **Playwright MCP** is for exploratory review: open the real app, navigate, click, type, hover, scroll, inspect accessibility snapshots, and capture screenshots while identifying visual problems.
- **Existing Playwright CI** (`scripts/browser-smoke.mjs` and `.github/workflows/browser-smoke.yml`) remains the repeatable regression gate across Chromium and WebKit.

CI screenshots and passing tests are useful evidence, but they do not replace interactive visual review. Never mark a visual review complete from a successful build or smoke run alone.

## One-time setup in GitHub Codespaces / VS Code

This repository includes a portable, workspace-root `.mcp.json` configuration for GitHub Copilot in VS Code. It uses the shared `mcpServers` format with an explicit `stdio` transport, so it is suitable for the Copilot agent host. When VS Code offers to start the workspace Playwright server, review the command and approve it.

To verify the connection, open Copilot Chat in Agent mode and inspect the available tools, or use **MCP: List Servers** from the Command Palette in the VS Code MCP manager. In Copilot's newer agent runtime, confirm the server is available to the active Copilot session, not only listed in the editor-managed server panel.

The Playwright MCP server uses Node.js 18+ and downloads its browser on first use. It runs headless and with an isolated browser context: screenshots and browser interactions remain available, but your personal browser cookies are not reused.

### Claude Code is optional

Claude Code itself is not included in Claude Free; Anthropic currently lists it under paid plans. You do not need Claude Code or a paid Claude subscription for this workflow. The same Playwright MCP server can be used by supported MCP clients, including VS Code with GitHub Copilot.

## Start local Sonora

From the repository root:

```bash
npm ci
npm run dev
```

The existing `scripts/dev.mjs` starts the Sonora API and Vite UI. Keep it running while inspecting. Navigate the Playwright MCP browser to:

```text
http://127.0.0.1:3000
```

Use the local app, not the production Render URL.

## The review loop — one resource at a time

1. **Identify the transferable principle.** Record the upstream repository, exact commit/revision, license, skill path, and the Sonora screen/component it could affect. Do not copy a resource wholesale.
2. **Capture the untouched baseline.** Open the affected screen and capture the same viewport sizes that will be used after the change.
3. **Explore interactively.** Navigate, take accessibility snapshots, click, hover, type, use keyboard controls, open/dismiss dialogs and popovers, scroll, and capture the resulting states. Check console errors and failed same-origin requests when relevant.
4. **Describe evidence before editing.** Record screen, viewport, state/action, visible symptom, expected behavior, and relevant DOM/accessibility evidence. Separate observations from design opinions.
5. **Make the smallest justified change.** Preserve Sonora's approved design system and existing audio/DSP behavior. Do not introduce unrelated frameworks, fonts, palettes, dependencies, or platform assumptions from a resource.
6. **Repeat the identical browser path.** Revisit the same screen, viewport, and interaction. Capture an after screenshot and compare it directly with the baseline.
7. **Promote durable regressions into CI.** Add deterministic tests for behavior that should stay protected. Keep exploratory screenshots and temporary artifacts out of committed source unless they are deliberate design evidence.
8. **Record the outcome.** A resource is complete only when its visual review, interaction review, implementation/no-op decision, and relevant validation evidence are recorded.

## Standard viewport matrix

Use these dimensions consistently for before/after comparisons:

| Context | Viewport | Pointer |
|---|---:|---|
| Desktop | 1440 × 1000 | Fine |
| Compact desktop / touch tablet | 1024 × 900 | Coarse |
| Tablet | 768 × 1024 | Coarse |
| Mobile | 390 × 844 | Coarse |
| Narrow mobile | 360 × 780 | Coarse |

At relevant widths check horizontal overflow, clipped labels, off-screen primary actions, fixed/sticky controls, scroll containers, and touch target sizes. Emulate reduced motion for animation reviews.

## Sonora routes and interactions

Hash routes to inspect:

- Dashboard: `#dashboard`
- Studio: `#studio`
- Reference Match: `#reference`
- Mastering: `#mastering`
- Analysis: `#analysis`
- Export: `#export`
- Settings: `#settings`
- Projects: `#projects`
- Plans: `#plans`

Prioritize these paths:

- **Dashboard:** first-run empty state, import/blank-project actions, workflow cards, progress hierarchy, narrow-screen navigation.
- **Global navigation:** primary items, More menu, arrow keys, Escape, focus return, disabled destination explanations.
- **Studio:** empty project, adding an empty track, track controls, track settings flyout, transport tools popover, AI Assistant open/close, timeline and bottom tool row.
- **Reference Match:** target/reference empty states, upload affordances, help dialog, comparison hierarchy, controls at tablet/mobile widths.
- **Mastering and Export:** primary actions, settings, format controls, status feedback, scrolling and overflow.
- **Projects:** empty state, create/open project, search/no-results recovery, tour and dismissal controls.
- **Plans:** plan cards, billing-period switch, mobile layout and factual content.

Use empty/test projects and synthetic or non-sensitive material only. Do not execute real payments, modify production data, or upload private audio during browser review.

## Evidence checklist

For every visual issue retain:

- Resource and exact upstream revision.
- Sonora route and relevant component.
- Viewport dimensions and pointer mode.
- Before/after screenshots.
- Reproduction action sequence.
- Accessibility snapshot or relevant element/role evidence.
- Console errors and failed same-origin requests, when relevant.
- Decision: fix, defer with reason, or deliberate no-op.
- CI run and browser-engine result after the change.

A screenshot does not prove keyboard/touch behavior; a passing interaction assertion does not prove visual quality. Use both.

## Safety and scope

- Continue on `work/sonora-19-repository-transformation`; do not create a branch or PR for each resource.
- Do not merge, deploy, change Render settings, or alter production data.
- Do not use live Stripe, production Supabase, or real billing flows.
- Never commit cookies, storage-state files, credentials, or personal session data.
- Keep browser navigation on the local Sonora app unless an external resource site is specifically required for reading its documentation.
- Avoid arbitrary JavaScript execution in the browser. Playwright MCP's code-execution tool is equivalent to remote code execution; only use it when genuinely necessary and only against the trusted local Sonora app.
- A visual-only correction must not alter DSP, AudioWorklet, engine parameters, loudness/true-peak calculations, project data, or export behavior.

## Official references

- Playwright MCP installation: https://playwright.dev/mcp/installation
- Playwright MCP capabilities/configuration: https://playwright.dev/docs/getting-started-mcp
- Claude Code MCP project configuration/approval: https://code.claude.com/docs/en/mcp
