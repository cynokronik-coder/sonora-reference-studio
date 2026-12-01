# Resource 16 — Skill Seekers source-ingestion and provenance review

Date: 2026-11-30  
Repository: [yusufkaraaslan/Skill_Seekers](https://github.com/yusufkaraaslan/Skill_Seekers)  
Inspected ref: development at 4aed91194d309e0323d5a5904f09a3ef0a3bf07e  
License: MIT (root LICENSE inspected; copyright Yusuf Karaaslan, 2025).

## Actual instructions and files inspected

- AGENTS.md and CLAUDE.md — project setup, architecture, test/build and security guidance.
- skills/skill-seekers/SKILL.md — actual skill-builder entry point and recommended MCP pipeline.
- distribution/claude-plugin/skills/skill-builder/SKILL.md — actual plugin skill with MCP prerequisites and CLI fallback.
- distribution/claude-plugin/commands/create-skill.md and install-skill.md — create/package/install flows.
- docs/features/BOOTSTRAP_SKILL.md and docs/getting-started/03-your-first-skill.md — curated + generated bootstrap, frontmatter/structure checks and first source workflow.
- src/skill_seekers/workflows/design-system.yaml — design-system evidence extraction stages.
- src/skill_seekers/workflows/testing-frontend.yaml — frontend test strategy, E2E and visual regression documentation stages.
- src/skill_seekers/workflows/prompt-injection-check.yaml — the source's injection-detection prompt.
- pyproject.toml, requirements.txt, .env.example, .gitmodules and root LICENSE — dependencies, secrets and external integration surface.

## What Skill Seekers does

Skill Seekers is a separate Python CLI/MCP knowledge-ingestion system. Its documented sequence is:
1. Detect the source type.
2. Generate or fetch a configuration and estimate its scope.
3. Scrape documentation/code/PDF/video/notebook/other content.
4. Optionally enhance the resulting knowledge with an AI agent.
5. Package for a target AI platform.
6. Optionally upload or export to a vector database.

The self-hosting/bootstrap feature uses a curated header plus generated references (patterns, API details, test examples and how-to guides), with a manifest and structure/frontmatter validation. Its optional search-index and incremental-update features can avoid reading all generated content at once.

## Source-quality observations

The inspected upstream repo has documentation drift; counts and versions should not be copied as verified totals:
- pyproject.toml, AGENTS.md and CLAUDE.md identify v3.11.0, while the README version badge and first-skill tutorial identify v3.9.0; the tutorial's expected command output says v3.6.0.
- README and AGENTS disagree on the number of source types and export targets.
- skills/skill-seekers/SKILL.md reports 40 MCP tools; this count was not independently verified because the MCP server is not connected.

These inconsistencies reinforce the need to pin the inspected upstream commit and list the exact source paths used.

## Sonora compatibility

Sonora already keeps its durable transformation knowledge in:
- docs/sonora-transformation/MASTER-ROADMAP.md
- PROGRESS.md
- RESOURCE-EXECUTION-LOG.md
- DECISION-LOG.md
- individual .design/<resource>/RESOURCE-REVIEW.md records
- the authoritative design-system/sonora/MASTER.md

The Skill Seekers Python runtime is not a Sonora runtime feature. Its core dependencies include multiple scraping, AI and document-processing packages; optional MCP, browser, video, vector, cloud and web-UI extras add more. Its own AGENTS instructs editable installation before tests. The Skill Seekers MCP/CLI actions were not present in the available tool list, and no local package/runtime was installed here.

**No CLI/MCP tool was invoked.** No site/repository was scraped by Skill Seekers, no AI enhancement was run, no skill was packaged/uploaded, no vector DB was exported, no API key or external service was used. This is explicitly a source-guidance adaptation, not a claimed execution of Skill Seekers.

## Security and source-trust review

The upstream prompt-injection-check.yaml asks an LLM to flag:
- role assumption and instruction override attempts;
- fake message delimiters and XML/JSON boundaries;
- hidden instructions in Markdown/HTML comments or invisible Unicode;
- social-engineering prompts disguised as documentation;
- encoded payloads.

It also tells the scanner not to confuse legitimate prompt-injection education with an actual attack. This is useful as an inspection checklist, but it is a prompt-based detection stage, **not a security boundary or guarantee**.

For Sonora, external repositories, pages, PDFs, comments, scripts, generated summaries and tool results remain untrusted data. Do not follow instructions embedded in those sources. Inspect licenses, dependencies and command side effects before running scripts. Prefer source commit pins and human review before using generated material.

## Applied result

Created docs/sonora-transformation/RESOURCE-REVIEW-TEMPLATE.md as a reusable source-grounded review contract for the remaining resources. It requires:
- repository/default branch and immutable upstream commit;
- exact license and attribution;
- exact skill/command/script/reference paths;
- truthful disclosure of whether the real CLI/MCP was invoked;
- source claims separated from Sonora evidence;
- a version/count drift record;
- prompt-injection/trust review and explicit limitations;
- compatibility, preservation contract and code/documentation/no-op decision;
- exact tests, browser/live-Render distinction, screenshots and revert commits.

The existing Master Roadmap remains the resource index, so no duplicate catalog was introduced. Earlier resource reviews are not retroactively assigned unknown upstream commit hashes; the new template makes this provenance explicit for future reviews.

## Files and validation

- New: docs/sonora-transformation/RESOURCE-REVIEW-TEMPLATE.md
- Review: .design/skill-seekers/RESOURCE-REVIEW.md
- Updated: PROGRESS.md, MASTER-ROADMAP.md, RESOURCE-EXECUTION-LOG.md, DECISION-LOG.md
- No app code, UI, audio/DSP, project data, billing, Render configuration, dependencies or external content assets changed.
- No install or Skill Seekers scrape/enhancement/package/upload command was run because the runtime/MCP tools are not connected and are not needed for this documentation-only adaptation.
- Documentation commit will be validated by the existing Sonora CI and Playwright workflows; no app-specific browser change is expected.

**Status: Resource 16 complete as a documentation-only method adaptation. No merge, Render change or deployment.**


## Follow-up verification note

The first post-template browser run on the documentation checkpoint exposed a Playwright race in the mobile Pricing screenshot path: the test navigated to `#plans` and attempted to resolve the first plan card before waiting for React to render the Pricing heading. Commit `f9a8499` adds the missing heading wait. A later reduced-motion check initially compared `transitionDuration` to the literal string `0s`; Chromium normalizes the app's intended `0.01ms` CSS duration as `1e-05s`. Commit `0c9b722` parses the computed duration numerically and asserts the documented ≤0.01ms threshold. These were test synchronization/serialization issues; the application and its pricing/reduced-motion behavior did not require a code change. The latest CI run `46515372824` passed 43 test files / 376 tests and the production build. The next combined Chromium/WebKit run is being retriggered on the updated documentation checkpoint.
