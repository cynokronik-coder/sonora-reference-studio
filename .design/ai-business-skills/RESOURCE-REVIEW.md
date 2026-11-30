# Resource 15 — AI business skills: product positioning, offer and pricing

Date: 2026-11-30  
Source: [AI Business Skills by minhnv0807](https://github.com/minhnv0807/ai-business-skills)  
License: MIT (root `LICENSE` inspected); root `NOTICE.md` also reviewed. No source code or packaged skill was copied into Sonora.

## Exact upstream material used

- `AGENTS.md` and repository `README.md` for operating rules and catalog shape.
- `skills/en/product-marketing-context-global/SKILL.md` — foundation context, customer/product facts and proof discipline.
- `skills/en/17-pricing-strategy-global/SKILL.md` — tier architecture, value and regional price hygiene.
- `skills/en/31-offer-design-global/SKILL.md` — outcome/proof/risk/effort and honest offer packaging.
- `skills/en/58-positioning-global/SKILL.md` — audience, category alternatives, differentiators and substantiation.
- `skills/en/59-go-to-market-global/SKILL.md` — launch-plan inputs and evidence requirements.
- `skills/en/12-landing-page-brief-global/SKILL.md` — landing page brief and conversion hierarchy. It is designed primarily for a new page; it was used only as an audit lens for the existing Sonora product page.

The upstream README, repository metadata and recursive tree do not report the same skill count. The English/Vietnamese skill folders contain 132 entry-point files in the tree and 14 additional module skill files; README says 147 while repository metadata describes 138. This discrepancy was not silently normalized. The entire pack, installers and agent files were not added.

## Sonora product truth from source

The evidence base was the active Sonora design system, Landing and Monetization source, the server billing/entitlement implementation, `.env.example` and the billing migration.

### What the current product does

- Browser-based audio production workspace aimed in the current product copy at independent artists and producers.
- Audio import/playback, local DSP processors, local analysis and Reference Match, project editing and offline render/export are included across all four plans.
- Reference Match compares measured characteristics (including frequency balance, loudness, dynamics and stereo behaviour) and supports editable processing suggestions; it does not copy a reference performance or promise an identical result.
- Connected AI assistant requests are separate from local audio analysis/DSP. The product says one credit is charged for each authenticated connected-AI assistant request.
- The server's `PLAN_LIMITS` are Free 10, Creator 100, Pro 400 and Studio 1,200 connected-AI credits per month. These match the plan cards and comparison table.

### Current offer as coded

| Plan | Proposed monthly price | Proposed annual total | Effective annual monthly figure | Monthly AI credits |
|---|---:|---:|---:|---:|
| Free | €0 | €0 | €0 | 10 |
| Creator | €12.90 | €129 | €10.75 | 100 |
| Pro | €24.90 | €249 | €20.75 | 400 |
| Studio | €49.90 | €499 | €41.58 | 1,200 |

The annual totals equal ten monthly payments (a two-month discount compared with twelve monthly payments). These values are **proposals**, not verified live prices.

Other displayed amounts are also proposed:
- One-time AI credit packs: 100 for €3.90, 500 for €14.90, and 1,500 for €34.90.
- Preset marketplace: €4.90–€19.90.
- Human-reviewed mastering: €29–€99 per track.
- Academy courses: €19–€79.
- Team tier: €79–€149 per month.
- Partner commission proposals: 20%, 25% and 30% recurring.

The marketplace, mastering hand-off, Academy, team accounts and affiliate programme are explicitly marked planned/not orderable/not connected. Their cards are disabled. No offer or commission has been represented as currently available.

## Positioning read

**Evidence-based direction:** Sonora is a local-first audio production and reference-matching workspace for independent artists and producers who want to understand what differs from a reference, inspect and edit a real processing chain, and retain control before rendering their own result.

The differentiators the product can currently demonstrate are:
1. A working local audio/DSP workspace rather than an AI-only “finish” button.
2. Measured reference comparisons and editable processing suggestions.
3. User approval before suggested changes are applied.
4. Offline render/export and post-render verification.
5. The same local DSP, analysis and export tools remain available on every subscription tier; paid tiers currently scale connected-AI usage only.

**Audience caveat:** “Independent artists and producers” is the intended audience in Sonora's own copy, not a validated ICP from interviews or observed customer cohorts. No primary geography or market segment should be inferred solely from EUR-denominated proposals.

**Not a fit based on the implemented scope:** a customer who requires one-click exact duplication of a reference track, a guaranteed mastering outcome, or a full replacement for every recording/arrangement DAW workflow.

## Proof inventory and unknowns

**Source-backed proof exists for:** implemented local tools, DSP processor families, analysis/Reference Match screens, preview-before-apply language, render/export flows, monthly server-side AI allowance enforcement, and explicit unavailable/planned states.

**Not present in the repository:** validated customer interviews, paid-customer counts, outcome metrics, retention/churn, activation and conversion rates, acquisition cost, lifetime value, AI cost per request, gross margin, willingness-to-pay research, competitive price benchmarking, customer testimonials or independently measured mastering-quality outcomes.

No competitor superiority, market leadership, guaranteed outcome, popularity ranking, customer proof, financial forecast, CAC/LTV calculation or GTM calendar has been invented.

## Changes applied

- Removed `popular: true`, the “Most popular” badge and the special Pro-card/CTA/comparison styling from `src/screens/Monetization.tsx`. Without sales or preference data, Sonora cannot claim Pro is the most popular plan.
- The Free/Creator/Pro/Studio tiers and every price, annual figure, AI credit allowance, marketplace price and commission proposal remain unchanged.
- Added browser checks that the Monetization page contains exactly four documented plans, has no unsubstantiated popularity label, retains its proposed-price disclaimers, exposes only the documented AI-usage plan differentiation, and actually changes the displayed Creator price when switching monthly/yearly.
- Added pricing screenshots and horizontal-overflow checks for the 1440px desktop and 390px mobile viewport.
- No new dependency, no Stripe secret or server setting changes, no change to checkout logic, no plan entitlement changes.

## Pre-launch gate: Stripe price parity

The Monetization UI contains static proposed euro values. The checkout server uses environment-configured `STRIPE_PRICE_*` Price IDs. The `/api/billing/status` endpoint returns configuration booleans (not Stripe amounts), so Sonora cannot currently prove from its UI that the configured Stripe Price ID amount/currency/interval matches the displayed proposal.

Before enabling payments, reconcile:
- all six subscription Price IDs (Creator/Pro/Studio × monthly/yearly);
- all three credit-pack Price IDs (100/500/1,500);
- amount, currency, recurring interval and annual total;
- applicable VAT display, legal terms, refunds and cancellation;
- successful test-mode checkout, webhook, entitlement, portal and refund paths.

The repository's `.env.example` sets `SONORA_BILLING_ENABLED=false`. This is a safe example default, not proof of the current Render environment. No live Render billing configuration was inspected. Do not treat the displayed prices as live offers until the server configuration is reconciled and the release switch is deliberately enabled.

## Validation

Code change commit: `f08574ba335362c3a94f9eec7976d80063b6145a`  
Browser capture commits: `7fc49ef9df31556ff9be170f56283572dc60139b`, `e59b97ab2f37a4b008e8117750888dc82edf7572`

- Sonora CI run `46494255948`: PASS. 43 test files / 376 tests; TypeScript and Vite production build pass.
- Playwright Chromium browser smoke run `46494255973`: PASS. Four plan cards, no “Most popular” claim, proposed-price notices, connected-AI allowance disclosure, monthly/yearly price switching and no horizontal overflow at 1440px and 390px.
- Screenshot artifact `15411484943`: downloaded and inspected. `plans-cards-desktop.png` is 1440×1000; `plans-cards-mobile-390.png` is 390×844. The cards use equal visual treatment and retain readable prices, credits and CTAs. Other existing product screenshots remain in the artifact.

No merge into `main`, no Render setting change and no deployment.
