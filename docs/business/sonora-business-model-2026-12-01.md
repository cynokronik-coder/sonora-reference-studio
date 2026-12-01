# Sonora business model review — task 43

**Version:** 1.0  
**Review date:** 2026-12-01  
**Scope:** analysis and recommendations only; no product, pricing, quota, entitlement, Stripe, or production changes  
**Repository baseline:** `main` at `7b82c2466bd06cf0f8e6ebe0324046d5622bcf3c`

## Executive conclusion

Sonora's strongest commercial distinction is a **local-first mastering workspace**: audio import, analysis, Reference Match measurements, built-in DSP, project editing, and offline export are not metered by the current server entitlement system. The only implemented paid usage boundary is the authenticated connected-AI assistant allowance.

Keep that boundary. Do not put a paywall on local DSP, local analysis, Reference Match measurements, project editing, or offline exports. A new artist should be able to finish five local masters without being forced to subscribe. Monetize the time-saving AI layer first; add cloud sync and cloud audio processing only after their costs and reliability are measured.

The current 10-credit Free allowance can support a simple five-track journey if the artist uses about two connected-AI requests per track. It does not leave room for iterative coaching. A **10–15 request/month Free test** is the most defensible first experiment: 10 is the current code baseline; 15 would support one extra revision per track. This is a research recommendation, not an instruction to change the product.

The existing price points remain hypotheses, not validated live offers. The repository documentation says live Supabase/Stripe configuration is still required and checkout is guarded by a server-side release switch. No live billing state was inspected in this review.

## 1. Competitive models observed on 2026-12-01

Prices and offers vary by country, platform, tax, promotion, and billing term. The examples below describe the published model, not a claim that Sonora should copy the feature set.

| Product | Model | Useful signal for Sonora |
|---|---|---|
| BandLab | Free creation core, paid membership for enhanced tools and artist services, plus separately purchasable AI tokens | Keep the creative core useful for free; sell higher-frequency AI and convenience. BandLab's November 2026 membership materials describe a 3-day trial and paid Pro/Max tiers; its help centre separately describes monthly AI tokens and token packs. |
| Moises | Free allowance bounded by uploads/minutes; paid tiers expand separation duration, stem choice, reference mastering and AI generation credits | Meter expensive server-side audio operations by minutes or jobs, not by the number of local DSP actions. Its current help page lists 5-minute Free stem separation and 20-minute Premium/Pro separation; its November 2026 offer page lists monthly generation credits separately from separation. |
| LANDR | Subscription bundles plus per-use mastering; subscription mastering credits can roll over while the subscription remains active | A recurring plan can be paired with a per-track purchase. Credit rollover is a useful retention mechanic, but only if unused liability and provider cost are understood. |
| eMastered | Free full-length preview, paid download/subscription, reference mastering and advanced controls; published subscription tiers include fair-use language | Let users hear/compare a result before asking for payment. “Unlimited” should always be qualified by a transparent fair-use policy and output format. |
| Ableton Live | Full-featured 30-day Suite trial, no credit card required | A meaningful trial can expose the whole workflow without permanently crippling the free experience. |
| FL Studio | Paid perpetual editions with lifetime updates; free demo; optional cloud subscription add-on | A local audio engine can remain a durable product value rather than being converted into a recurring usage toll. |
| Logic Pro | Standalone purchase as well as an Apple Creator Studio subscription bundle | Buyers value both ownership and subscription bundles; avoid assuming every musician prefers recurring billing. |

### Competitive takeaways

1. **Free must demonstrate the outcome.** BandLab and Moises provide usable creation/practice workflows before payment. Sonora can go further by keeping local mastering and export available.
2. **Meter the expensive operation, not the whole application.** Moises' duration/upload limits are attached to server-side separation. Sonora's local EQ, compression, limiting, analysis and offline rendering do not create the same per-job provider bill.
3. **Separate AI wallets by cost driver.** A text assistant request, an audio stem-separation minute and a cloud-storage GB-month are not interchangeable units.
4. **Preview before purchase.** eMastered and LANDR make it possible to experience mastering before buying a download or plan. Sonora already has local A/B and editable processing; do not make a paid export the only way to hear the result.
5. **Do not compete on “unlimited AI” without fair-use and cost telemetry.** A fixed monthly subscription can be exposed by a small number of high-volume users.

## 2. Sonora implementation audit

### 2.1 Monetization UI

Reviewed: `src/screens/Monetization.tsx`.

The UI currently declares these illustrative tiers:

| Plan | Monthly display | Annual total | Monthly-equivalent annual price | AI credits/month |
|---|---:|---:|---:|---:|
| Free | €0 | €0 | €0 | 10 |
| Creator | €12.90 | €129 | €10.75 | 100 |
| Pro | €24.90 | €249 | €20.75 | 400 |
| Studio | €49.90 | €499 | €41.58 | 1,200 |

The UI also lists one-time packs of 100 / 500 / 1,500 AI credits at €3.90 / €14.90 / €34.90. These values are explicitly described as illustrative launch pricing in the UI and repository monetization notes. They are **not verified live offers**.

The comparison table currently labels cloud project sync and team collaboration as planned. Marketplace products, human-reviewed mastering and education are presented as roadmap items, not working order/fulfilment flows. Do not include those roadmap cards in current MRR assumptions.

### 2.2 Billing and entitlement enforcement

Reviewed: `src/lib/billing.ts`, `server/index.mjs`, `supabase/migrations/20261105000100_billing_auth.sql`, `MONETIZATION.md`.

Implemented in the repository:

- Browser UI calls server endpoints for billing status and authenticated entitlements.
- Server validates the Supabase bearer token before account/billing operations.
- Subscription price IDs are resolved on the server from plan + interval; the browser does not submit an arbitrary amount or Stripe price ID.
- Checkout and credit top-ups are guarded by `SONORA_BILLING_ENABLED=true`, Supabase configuration, Stripe configuration and the required Price IDs.
- Stripe webhook signatures are checked against the raw body; event IDs are recorded for deduplication.
- The database has private subscription, customer, Stripe event, AI credit ledger and credit-purchase tables with RLS and service-role-only writes.
- `reserve_ai_credit` takes a per-user advisory transaction lock and reserves one credit before a connected assistant request. A successful provider response is captured; provider/network failures release the reservation.
- Purchased credits are used after the current monthly allowance is exhausted. A verified payment webhook grants a top-up; refund events mark the associated purchase as refunded.

The server-side limits match the UI: Free 10, Creator 100, Pro 400 and Studio 1,200 credits per subscription period. One connected assistant request costs one credit, regardless of prompt length or the number of tool results it uses.

### 2.3 What is and is not metered today

| Activity | Current execution path | Current entitlement charge |
|---|---|---|
| Import audio | Browser / local storage | None |
| Playback and timeline editing | Browser audio engine | None |
| Audio analysis and Reference Match measurements | Local analysis workers / browser | None |
| Built-in EQ, dynamics, limiter and other DSP | Local audio engine | None |
| Offline render and export | Browser / local render path | None |
| Connected AI assistant | Server → OpenAI Responses API | 1 AI credit per successful request |
| `request_audio_analysis` assistant tool | Requests local browser analysis; it does not upload the raw audio file to the AI provider | The enclosing connected-AI request still costs 1 credit |
| AI stem separation / cloud mastering | Not implemented as a server product in the reviewed paths | No current minute allowance |
| Cloud project/audio sync | Not implemented; project metadata and audio blobs are stored in browser IndexedDB | No current storage entitlement |
| Project count / local history | No server-side project quota found | No current project/history charge |
| Batch mastering queue | Settings documentation says the export pipeline is single-project and batch mastering is not implemented | Not applicable |

The assistant server sends structured project context to the Responses API, with a 180,000-character context ceiling and a maximum output of 1,800 tokens. The default model name in the server is `gpt-6-astra`, overridable by environment. The request code does not persist provider input/output token usage or per-request monetary cost in the credit ledger. Consequently, the actual euro cost of a credit cannot be derived from this repository alone.

### 2.4 Gaps and risks to resolve before public billing

1. **One-credit-per-request is a blunt cost unit.** A short conceptual answer and a long-context multi-step proposal both cost one credit. Instrument actual provider usage before promising a stable gross margin.
2. **No cost attribution in the ledger.** Store model, input/output tokens, provider-reported cost where available, operation class, latency and request outcome. Do not store raw audio or unnecessary project content for this purpose.
3. **Limit-reached UX is incomplete.** The server returns HTTP 402 with credit details, but the assistant error text says “upgrade or wait” and does not direct the user to the existing top-up section. Show remaining credits and a clear, non-blocking route to Plans / AI credits.
4. **Webhook deduplication is not one database transaction with all side effects.** The current flow checks for an event, applies its side effect, then records the event. Concurrent duplicate deliveries can race. Make event receipt and fulfilment idempotent under concurrency before live sales.
5. **Entitlement reads perform multiple ledger/purchase queries.** At scale, prefer an indexed aggregate/RPC or a materialized usage summary, with reconciliation against the append-only ledger.
6. **No cloud entitlement should be advertised as active.** The project, audio blobs and exports remain local to the browser. Cloud sync, team seats, project quotas, history retention and server-side audio minutes are roadmap items.
7. **No public billing readiness is assumed.** Repository documentation states that Supabase migration/configuration, Stripe secrets, all Price IDs, test-mode validation and the release switch are required. This analysis did not inspect Render environment variables or customer/production data.

## 3. Five-track new-user journey simulation

**Scenario:** a new self-producing artist signs up, wants to finish five stereo songs, and wants Sonora to help them understand and improve each master.

1. **Import.** The artist creates a project and imports a stereo mix. The source asset is persisted in browser IndexedDB. No server upload, AI credit or project quota is involved.
2. **Analysis.** Sonora's local analysis measures the imported audio. If the artist asks the connected assistant to interpret missing measurements, the assistant can call `request_audio_analysis`; the actual analysis runs in the browser, but the enclosing assistant request still consumes one credit.
3. **Reference Match.** The artist imports a reference and compares local measurements. The matching workflow is local and does not consume an AI credit. The reference audio is not sent as raw audio to the assistant provider by the reviewed request path.
4. **Mastering.** The artist edits the built-in processors and auditions changes locally. DSP changes do not consume credits. A separate song master is handled as a project/workflow; the current settings documentation says a batch mastering queue is not implemented.
5. **Export.** Offline export remains available without a subscription or AI credit. The artist can complete five local masters even after the connected-AI allowance reaches zero.
6. **AI assistance.** Assume two connected requests per song: one diagnosis/interpretation and one previewable processor proposal. Five songs × two requests = 10 credits. The current Free allowance covers this exact path, with no revision headroom.
7. **Limit reached.** A third request on any song, or one follow-up revision per song, exceeds the 10-credit allowance. The server rejects the next request with HTTP 402. The artist can still edit, analyse, audition and export locally. The current error tells them to upgrade or wait; the UI has a separate AI-credit top-up section, but the limit message does not guide them there.
8. **Purchase decision.** If the artist values AI explanations and iterative proposals, Creator's 100-request allowance is the first paid step. If they only need local mastering/export, there is no product-enforced reason to subscribe. If checkout is not configured/enabled, the displayed purchase action remains disabled and no sale can be assumed.

**Conversion implication:** Sonora should not manufacture a failure at export. The natural upgrade moment is “I want more AI decisions, saved cloud sessions, or cross-device continuity,” not “I am no longer allowed to download my own locally rendered audio.”

## 4. Recommended Free / paid boundary (proposal only)

### 4.1 Keep the local engine permanently useful

- Keep local import, playback, editing, all built-in DSP, local analysis, Reference Match measurements and offline export available on every tier.
- Do not impose a Free export watermark, resolution downgrade, forced cloud render, track-count gate or time-limited local project.
- Do not charge a text-AI credit for a local DSP operation or a local analysis that the user starts directly.
- Keep local projects and local history independent from cloud storage entitlements. Browser quota and device loss are real limitations; explain them honestly rather than presenting local storage as backup.

### 4.2 AI credits versus AI audio minutes

| Meter | Appropriate for | Recommendation |
|---|---|---|
| Connected assistant credits | Explanations, diagnosis, processor proposals and iterative coaching | Keep a simple monthly allowance, but add provider token/cost telemetry. Consider weighting very large or multi-step calls only after measuring them. |
| AI audio minutes / stems | Server-side separation, denoising, generative audio, or cloud mastering | Do not launch until a provider and per-minute cost are known. Use a separate minute/job wallet; never silently convert audio minutes into text credits. |
| Local DSP / analysis | Browser CPU work on the user's own device | Do not meter. Show device/performance constraints and allow offline use. |

Suggested initial experiment: retain 10 Free requests as the control group and test 15 as a separate cohort. Fifteen requests supports the five-track journey plus one revision per track. Keep paid allowances at the current hypothesis until measured usage and model cost justify a change. This is an experiment to evaluate, not an applied quota change.

### 4.3 Projects, cloud sync and history

No cloud sync or project quota is implemented today. If cloud sync is introduced, meter the **stored data and retention**, not local project count:

| Plan | Local projects / history | Proposed cloud sync | Proposed cloud version history |
|---|---|---|---|
| Free | Unlimited on-device, subject to browser storage | 1 GB / up to 3 synced projects as a starter experience | 7 days |
| Creator | Unlimited on-device | 25 GB / up to 15 synced projects | 30 days |
| Pro | Unlimited on-device | 100 GB / unlimited synced projects | 90 days |
| Studio | Unlimited on-device | 500 GB / unlimited synced projects | 365 days |

These are product-design hypotheses only. Before enabling them, choose object storage, implement ownership checks and signed URLs, deduplicate immutable audio assets, define deletion/retention, measure egress and backups, and add server-side enforcement. The proposed Free cloud allowance is optional; if its acquisition value does not cover storage/support costs, keep Free local-only rather than restricting local work.

Project count alone is a poor cost proxy: a project with no audio can be tiny, while one stereo WAV can be hundreds of megabytes. Charge against actual storage and transfer, with a visible quota meter. Keep version history metadata-only where possible; avoid copying full audio for every edit.

## 5. Revenue and contribution scenarios

These are **sensitivity scenarios, not forecasts**. They assume active registered users, not downloads or monthly visits. Prices are the current repository hypotheses, unchanged for this analysis.

### 5.1 Explicit assumptions

| Assumption | Conservative | Base | High |
|---|---:|---:|---:|
| Free-to-paid conversion | 1% | 3% | 6% |
| Paid tier mix (Creator / Pro / Studio) | 70% / 25% / 5% | 60% / 30% / 10% | 50% / 35% / 15% |
| Share billed annually | 30% | 50% | 70% |
| Monthly churn of paying accounts | 8% | 5% | 3% |
| 12-month paying-cohort retention if no replacement | 36.8% | 54.0% | 69.4% |
| Paid AI allowance utilisation | 20% | 30% | 60% |
| Free AI allowance utilisation | 20% | 30% | 60% |
| Assumed AI provider cost / completed request | €0.002 | €0.010 | €0.030 |
| Affiliate-attributed share of paid revenue | 15% | 25% | 30% |
| Affiliate commission on ex-VAT revenue | 10% | 10% | 15% |
| Modeled monthly infrastructure | €50 + €0.02 per registered user | €100 + €0.05 per registered user | €250 + €0.10 per registered user |

Other assumptions:

- Tier mix and annual share produce a monthly-equivalent **gross paid ARPU** of €16.86 / €18.52 / €20.01 respectively.
- Paid requests per paying user are the tier-weighted monthly allowances multiplied by the utilisation assumption: 46 / 90 / 222. Free requests per free user are 2 / 3 / 6.
- The AI unit costs above are sensitivity inputs, not OpenAI published prices. The configured model and token usage must be measured before a real margin decision.
- All consumer prices are assumed to include 20% French VAT for this simplified model. Ex-VAT revenue is gross ÷ 1.20; the VAT reserve is gross − ex-VAT. EU cross-border B2C sales require the relevant customer-country treatment and OSS reporting; 20% is not a universal EU rate.
- Stripe fees use the published standard EEA-card rate of 1.5% + €0.25 per successful payment. Monthly and annual payment frequencies are blended using the annual share; the annual transaction's fixed fee is spread over 12 months. Premium/international cards, FX, refunds, disputes and other payment methods are excluded.
- Affiliate commission is modeled only on the attributed share of ex-VAT subscription revenue. One-time top-ups, marketplace, human mastering services and distribution revenue are excluded.
- Infrastructure is a placeholder for app/API + database overhead, not a Render/Supabase quote. No cloud audio storage, egress, backups or AI stem-separation service is included.
- The contribution column is after VAT, modeled payment fees, affiliate commission, AI request costs and modeled infrastructure, but **before** salaries, support, marketing, refunds, chargebacks, legal/accounting, corporate taxes and other overhead.

### 5.2 Scenario outputs

Amounts are euros per month except ARR and ARPU. The VAT line is a reserve/remittance amount, not revenue.

| Scenario | Active users | Paying users | Gross MRR | Gross ARR (MRR × 12) | Paid ARPU / month | Blended ARPU / user | VAT reserve | Payment fees | Affiliate commission | AI cost | Infrastructure | Modeled contribution |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Conservative | 100 | 1 | €16.86 | €202 | €16.86 | €0.17 | €2.81 | €0.43 | €0.21 | €0.49 | €52 | **−€39** |
| Conservative | 1,000 | 10 | €168.62 | €2,024 | €16.86 | €0.17 | €28.10 | €4.34 | €2.11 | €4.88 | €70 | **€59** |
| Conservative | 10,000 | 100 | €1,686.25 | €20,235 | €16.86 | €0.17 | €281.04 | €43.42 | €21.08 | €48.80 | €250 | **€1,042** |
| Base | 100 | 3 | €55.55 | €667 | €18.52 | €0.56 | €9.26 | €1.24 | €1.16 | €5.61 | €105 | **−€67** |
| Base | 1,000 | 30 | €555.50 | €6,666 | €18.52 | €0.56 | €92.58 | €12.39 | €11.57 | €56.10 | €150 | **€233** |
| Base | 10,000 | 300 | €5,555.00 | €66,660 | €18.52 | €0.56 | €925.83 | €123.95 | €115.73 | €561.00 | €600 | **€3,228** |
| High | 100 | 6 | €120.05 | €1,441 | €20.01 | €1.20 | €20.01 | €2.34 | €4.50 | €56.88 | €260 | **−€224** |
| High | 1,000 | 60 | €1,200.45 | €14,405 | €20.01 | €1.20 | €200.07 | €23.38 | €45.02 | €568.80 | €350 | **€13** |
| High | 10,000 | 600 | €12,004.50 | €144,054 | €20.01 | €1.20 | €2,000.75 | €233.82 | €450.17 | €5,688.00 | €1,250 | **€2,382** |

### 5.3 Interpretation

- At 100 active users, every scenario is loss-making under the assumed fixed infrastructure floor. This is normal for an early product; it is not evidence that the unit model is broken.
- At 1,000 users, the high-usage/high-cost case is close to break-even. A 6% conversion rate does not automatically make the model healthy if each paying account consumes a large share of expensive AI allowance.
- At 10,000 users, the base case produces about €5.6k gross MRR and €3.2k modeled monthly contribution before people and overhead. This is a sensitivity output, not a business forecast.
- AI usage is the largest variable-cost uncertainty in the high case. If average provider cost per request is 3 cents and users consume 60% of their allowances, the current 1,200-credit Studio allowance can become expensive. Introduce request-cost telemetry and abuse controls before increasing included allowances.
- The model excludes cloud storage because Sonora does not currently sync project audio to a server. Once sync exists, add GB-month, egress, backup and retention costs separately; do not hide them inside the AI-credit estimate.
- Annual plans improve cash collection but reduce monthly-equivalent ARPU. ARR here is a normalized run-rate (MRR × 12), not the timing of cash received from annual prepayments.

## 6. Recommended decision sequence

1. **Preserve local-first Free.** No paywall on local DSP, analysis, Reference Match measurements, editing or offline export.
2. **Instrument the AI cost.** Persist request ID, operation class, model, input/output tokens, provider cost, latency and reserve/capture/release outcome. Add dashboards for cost per active user and cost per paid account.
3. **Fix the limit-reached journey.** Show remaining credits, explain what remains free, and link to the AI-credit section without blocking local work.
4. **Run a 10-versus-15 Free-credit experiment.** Measure activation, five-track completion, assistant follow-up rate, conversion, cost per activated user and support burden. Do not infer success from sign-ups alone.
5. **Keep audio minutes separate.** Only introduce a separate stem/minute wallet after selecting a provider and measuring cost by duration, channel count, sample rate and output type.
6. **Build cloud sync as a distinct entitlement.** Start with project metadata and small assets, then add audio blobs after ownership, deletion, storage quotas, signed URLs and backup recovery are tested.
7. **Resolve billing reliability before live sales.** Make webhook processing transactionally idempotent, add refund/chargeback reconciliation and verify all flows in Stripe test mode.
8. **Validate prices with real users.** Interview artists who finish five masters per month and artists who finish one album per quarter. Test willingness to pay for AI iteration and cloud continuity separately; do not assume the current price card proves willingness to pay.

## 7. Source register

All pages accessed on 2026-12-01 unless a page date is noted.

### Competitor / product model sources

- [BandLab Membership FAQ](https://help.bandlab.com/hc/en-us/articles/20758981227033-BandLab-Membership-FAQ) — membership trial and Pro/Max plan comparison.
- [BandLab Membership announcement, 2026-11-16](https://blog.bandlab.com/bandlab-membership/) — current Pro/Max feature positioning.
- [BandLab Tokens, Credits and Claims](https://help.bandlab.com/hc/en-us/articles/55199825610777-Tokens-Credits-and-Claims) — separate monthly AI tokens and one-time token packs.
- [Moises: maximum file length](https://help.moises.ai/hc/en-us/articles/360010855680-What-is-the-maximum-file-length) — Free 5-minute and paid 20-minute separation limits.
- [Moises: Free stem choices](https://help.moises.ai/hc/en-us/articles/29530482524316-Which-instruments-can-be-separated-on-the-Free-plan) — Free stem options and 5-minute cap.
- [Moises Beat Friday ’26](https://moises.ai/beat-friday/) — current published promotion and distinct separation / generation allowances (promotion ends 2026-12-06; do not treat sale prices as permanent list prices).
- [LANDR: monthly subscription credits](https://support.landr.com/hc/en-us/articles/4406210825111-How-does-a-monthly-subscription-work) — monthly mastering credits and rollover while subscribed.
- [LANDR pricing terms](https://www.landr.com/pricing-terms) — per-use mastering fees and terms.
- [eMastered pricing](https://emastered.com/en/pricing) — free preview, reference mastering and paid downloads/subscription.
- [eMastered plan pricing view](https://emastered.com/login) — published plan options; regional/checkout confirmation required.
- [Ableton Live trial](https://www.ableton.com/en/trial/) — 30-day Live Suite trial, no credit card required.
- [Image-Line FL Studio pricing](https://www.image-line.com/fl-studio/pricing) — perpetual editions and lifetime free updates.
- [Apple Logic Pro](https://www.apple.com/logic-pro/) — standalone and Apple Creator Studio subscription options.

### Payments / tax sources

- [Stripe France pricing](https://stripe.com/en-FR/pricing) — standard EEA card rate of 1.5% + €0.25 per successful payment; other card types and conversion differ.
- [European Commission — One Stop Shop](https://vat-one-stop-shop.ec.europa.eu/one-stop-shop_en) — EU cross-border B2C VAT reporting scheme.
- [French tax authority — business VAT rates](https://www.impots.gouv.fr/international-professionnel/fiscalite-des-entreprises) — 20% standard rate for most services in mainland France; confirm classification and customer location with an accountant.

## 8. Scope and change log

- Version 1.0 — 2026-12-01: initial repository audit, five-track journey, competitor model comparison, scenario calculations and recommendations.
- This document is a research artifact only. It does not change application prices, AI-credit limits, project quotas, entitlements, billing logic, Stripe configuration, Render configuration or production data.
