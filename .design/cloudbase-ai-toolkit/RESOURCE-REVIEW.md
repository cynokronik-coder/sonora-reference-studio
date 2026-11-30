# Resource 19 — CloudBase AI Toolkit: provider and UI compatibility review

Date: 2026-11-30  
Repository: [TencentCloudBase/CloudBase-AI-Toolkit](https://github.com/TencentCloudBase/CloudBase-AI-Toolkit)  
Inspected snapshot: `main@c8b9ea9f5c058d2324bed4c4cea816e3549c588b`  
License: MIT (root `LICENSE` inspected; copyright Tencent CloudBase, 2025). The CloudBase UI Design skill also carries its own MIT `LICENSE.md`.

## Source inventory and provenance

The repository is a provider integration, not a standalone UI component library:
- 13 root workflow skill entrypoints under `skills/*/SKILL.md`;
- 31 top-level skill entrypoints under `config/.claude/skills/*/SKILL.md`;
- separate IDE/plugin mirrors (for example 32 Codex plugin skill copies).

The root README describes the product as a CloudBase integration layer for AI coding tools: Skills guide code; MCP connects to and operates CloudBase database, auth, functions, storage, hosting and deployment.

## Exact material inspected

- Root: `README.md`, `AGENTS.md`, `LICENSE`, `package.json`, `pnpm-workspace.yaml`, `cloudbaserc.json`.
- UI design: `config/.claude/skills/ui-design/SKILL.md`, `checklist.md`, `LICENSE.md`.
- Web engineering: `config/.claude/skills/web-development/SKILL.md`, `frameworks.md`, `browser-testing.md`.
- CloudBase contracts/security: `config/.claude/skills/cloudbase-code-review/SKILL.md`, `references/RULES_INDEX.md`, `references/rules/cross-cutting/SEC001.md`.
- Platform/backend: `config/.claude/skills/cloudbase-platform/SKILL.md`, `references/protocols/change-safety-protocol.md`, `deployment-gate.md`, `sensitive-runtime-data-protection.md`.
- Additional routing context: `config/.claude/skills/auth-web-cloudbase/SKILL.md`, `cloudbase-mcp/SKILL.md`, `postgresql-best-practices-cloudbase/SKILL.md`.
- Root workflow catalog: `skills/api-contract-review/SKILL.md`, `codebase-audit/SKILL.md`, `doc-freshness-review/SKILL.md`, `planning-workflows/SKILL.md`, `pr-review-fix/SKILL.md`.

## What transfers to Sonora

### 1. UI scene classification

The UI Design skill separates:
- **Persuade** — marketing/landing pages, where a deliberate expressive composition is useful;
- **Operate** — dashboards, forms, consoles and workspaces, where stable placement and predictable density matter;
- **Read** — documentation/help content, where a linear reading path and comfortable text measure matter.

For Sonora, Landing is a Persuade surface. Dashboard, Projects, Studio, Reference Match, Mastering, Export, Analysis and Settings are Operate surfaces. The stable workstation hierarchy should not be made asymmetric or animated just to look novel.

### 2. The skill's aesthetic prohibitions do not override the approved Sonora brand

CloudBase UI Design's default rules prohibit purple/violet/indigo and common fonts including Inter, but its own text includes a narrow explicit brand-system override when the project has a real, documented design/token source.

Sonora has that source: `design-system/sonora/MASTER.md`. It expressly defines dark studio minimalism, violet as the interaction accent, Inter for interface text and JetBrains Mono for technical values. The skill therefore does not justify removing those tokens. No palette/font rewrite or new visual framework is appropriate.

### 3. Web engineering practices

The Web Development skill says to:
- follow the framework/router/data/state patterns already present;
- keep state close to its consumer unless an existing shared store is the standard;
- prefer focused screen/component changes over broad repository refactors;
- avoid switching routers/bundlers without a concrete need;
- maintain TypeScript safety and validate user-visible changes in a browser;
- separate frontend framework work from backend-provider integration.

These are already consistent with Sonora's React 18, TypeScript, Vite, Tailwind and Zustand stack, its focused selectors, and the existing Chromium + WebKit Playwright CI workflow. The CloudBase skill references `agent-browser`; that separate tool was not available or invoked in this session. No browser validation was needed for this documentation-only no-op.

### 4. CloudBase-specific backend, API and operational guidance

The Toolkit includes CloudBase-specific skills for API contract review, auth, PostgreSQL, NoSQL, functions, storage, MCP and deployment. Its MCP server can operate real CloudBase environments. The source also requires:
- official-documentation-first API contract verification rather than guessed action names or parameters;
- explicit confirmation before non-trivial provider/data/security changes;
- a deployment gate before CloudRun, hosting, custom-domain binding or public exposure;
- runtime credential protection: never echo `x-cloudbase-context`, complete request headers, `process.env`, or credential-shaped values to clients.

These are valid controls for a future, explicitly authorized CloudBase integration. They are not reasons to add CloudBase now. No CloudBase runtime, credential, service or public deployment exists in Sonora, so the provider-specific SEC001 rule was not applied or claimed as a Sonora runtime test.

## Sonora compatibility check

Sonora's authoritative design baseline is `design-system/sonora/MASTER.md`. Its current app package is `sonora-reference-studio` and lists React, React DOM, Zustand and the existing audio/export dependencies; no `@cloudbase/*` SDK or CloudBase MCP dependency is present.

Adding the Toolkit would add a second provider with separate authentication, environment binding, database/storage/functions/hosting operations, credential handling and deployment semantics. That would be a backend architecture/provider decision, not a design-system improvement, and would risk duplicating the existing persistence/auth/deployment path.

The CloudBase root package is versioned `1.7.3`, while the README recent-update section and skill frontmatter use `2.37.x` / `2.37.9`. These appear to be different package and skill version namespaces; they are recorded separately rather than combined into one asserted toolkit version.

## Decision and files changed

**Decision: deliberate no-op for application code.**

No UI style, font, design token, route, state, backend, auth, database schema, CloudBase config, Render service, Stripe setting, AudioWorklet, DSP algorithm, project data or export behavior changed.

Only this research review and the existing transformation records are updated:
- `.design/cloudbase-ai-toolkit/RESOURCE-REVIEW.md`
- `docs/sonora-transformation/PROGRESS.md`
- `docs/sonora-transformation/MASTER-ROADMAP.md`
- `docs/sonora-transformation/RESOURCE-EXECUTION-LOG.md`
- `docs/sonora-transformation/DECISION-LOG.md`

No CloudBase plugin or MCP server was installed or connected. No `tcb` CLI, npm install, provider login, account/environment query, API operation, migration, deploy, publish or public exposure command was run. No secrets or service credentials were requested.

## Validation and limitations

- The decision is based on the pinned upstream tree and exact files listed above, plus Sonora's source package and design-system baseline.
- No Sonora source code or runtime dependency changed; no additional browser screenshot or app test was necessary for the decision itself.
- The documentation commit triggers the repository's normal Sonora CI/browser workflows for consistency.
- No live Render preview or live Supabase/Stripe configuration was inspected in this Resource 19 pass. This does not claim that all existing product integrations are release-ready.

**Status: Resource 19 complete as a deliberate no-op for application code. No merge, Render change, backend migration or deployment.**
