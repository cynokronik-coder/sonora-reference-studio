import { useEffect, useState, type ReactNode } from 'react';
import { ScreenTransition } from '../ui/ScreenTransition';
import { getAuthSession, isSupabaseAuthConfigured, subscribeToAuth, type AuthSession } from '../lib/auth';
import { getBillingStatus, getEntitlements, openBillingPortal, startCheckout, startCreditCheckout, type BillingStatus, type Entitlements, type PlanKey } from '../lib/billing';
import { T } from '../i18n';

type Section = 'plans' | 'credits' | 'marketplace' | 'partners';

const PLANS = [
  {
    key: 'free',
    name: 'Free',
    description: 'Explore the full local audio workspace with a small connected-AI allowance.',
    monthly: 0,
    annual: 0,
    annualTotal: 0,
    credits: '10 AI credits / month',
    features: ['Audio import and playback', 'All built-in local DSP processors', 'Local audio analysis and Reference Match', 'Offline rendering and export', '10 connected AI assistant credits each month'],
    cta: 'Included',
  },
  {
    key: 'creator',
    name: 'Creator',
    description: 'For independent artists using Sonora AI throughout their workflow.',
    monthly: 12.9,
    annual: 10.75,
    annualTotal: 129,
    credits: '100 AI credits / month',
    features: ['Everything in Free', '100 connected AI assistant credits each month', 'Account-level usage and billing dashboard', 'Optional one-time AI credit refills'],
    cta: 'Creator plan',
  },
  {
    key: 'pro',
    name: 'Pro',
    description: 'For producers who rely on frequent AI-assisted decisions.',
    monthly: 24.9,
    annual: 20.75,
    annualTotal: 249,
    credits: '400 AI credits / month',
    features: ['Everything in Creator', '400 connected AI assistant credits each month', 'Optional one-time AI credit refills', 'A higher allowance for ongoing production work'],
    cta: 'Choose Pro',
  },
  {
    key: 'studio',
    name: 'Studio',
    description: 'For high-volume AI-assisted production and engineering workflows.',
    monthly: 49.9,
    annual: 41.58,
    annualTotal: 499,
    credits: '1,200 AI credits / month',
    features: ['Everything in Pro', '1,200 connected AI assistant credits each month', 'Optional one-time AI credit refills', 'Designed for frequent professional use'],
    cta: 'Studio plan',
  },
] as const;

const CREDIT_PACKS = [
  { credits: '100', price: '€3.90', note: 'For occasional AI assistance' },
  { credits: '500', price: '€14.90', note: 'For regular project work' },
  { credits: '1,500', price: '€34.90', note: 'For intensive AI-assisted sessions' },
];

const MARKET_ITEMS = [
  { tag: 'PRESET MARKETPLACE', title: 'Production & mastering packs', price: '€4.90–€19.90', copy: 'Curated EQ, vocal, dynamics and genre-oriented starting points. Presets remain editable and are never presented as one-click guarantees.' },
  { tag: 'PRO SERVICES', title: 'Human-reviewed mastering', price: '€29–€99 / track', copy: 'An optional hand-off to a vetted engineer for a listening-based review and mastering service. This is a planned service, not an active order flow.' },
  { tag: 'SONORA ACADEMY', title: 'Mixing and mastering courses', price: '€19–€79', copy: 'Practical lessons, workflow guides and reference-matching education for producers who want to understand their decisions.' },
];

const COMPARISON = [
  ['Audio import & playback', '✓', '✓', '✓', '✓'],
  ['All local DSP processors', '✓', '✓', '✓', '✓'],
  ['Local analysis & Reference Match', '✓', '✓', '✓', '✓'],
  ['Offline rendering & export', '✓', '✓', '✓', '✓'],
  ['Included connected AI credits', '10 / month', '100 / month', '400 / month', '1,200 / month'],
  ['One-time AI credit refills', 'When enabled', 'When enabled', 'When enabled', 'When enabled'],
  ['Cloud project sync', 'Planned', 'Planned', 'Planned', 'Planned'],
  ['Team collaboration', 'Planned', 'Planned', 'Planned', 'Planned'],
];

const money = (value: number) => new Intl.NumberFormat('en-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(value);

function SectionButton({ active, children, onClick }: { active: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-11 rounded-lg border px-4 py-2.5 text-xs transition ${active ? 'border-accent/40 bg-accent/10 text-accent' : 'border-white/[.07] bg-white/[.025] text-ink-400 hover:border-white/15 hover:text-white'}`}
    >
      {children}
    </button>
  );
}

function StatusNote({ children }: { children: string }) {
  return <div className="rounded-xl border border-signal-amber/20 bg-signal-amber/[.06] px-3 py-2.5 text-2xs leading-relaxed text-amber-100/80">{children}</div>;
}

export default function Monetization({ onOpenAccount }: { onOpenAccount: () => void }) {
  const [section, setSection] = useState<Section>('plans');
  const [annual, setAnnual] = useState(true);
  const [billingStatus, setBillingStatus] = useState<BillingStatus | null>(null);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [entitlements, setEntitlements] = useState<Entitlements | null>(null);
  const [busyPlan, setBusyPlan] = useState<string | null>(null);
  const [busyCreditPack, setBusyCreditPack] = useState<string | null>(null);
  const [billingError, setBillingError] = useState<string | null>(null);
  const [billingMessage, setBillingMessage] = useState<string | null>(null);

  const refreshAccount = async (active: AuthSession | null) => {
    if (active) {
      try { setEntitlements(await getEntitlements()); }
      catch { setEntitlements(null); }
    } else {
      setEntitlements(null);
    }
  };

  useEffect(() => {
    let alive = true;
    void getBillingStatus().then((status) => { if (alive) setBillingStatus(status); }).catch(() => { if (alive) setBillingStatus(null); });
    void getAuthSession().then((active) => {
      if (!alive) return;
      setSession(active);
      void refreshAccount(active);
    });
    const unsubscribe = subscribeToAuth((active) => {
      if (!alive) return;
      setSession(active);
      void refreshAccount(active);
    });
    return () => { alive = false; unsubscribe(); };
  }, []);

  const billingReady = Boolean(billingStatus?.checkoutEnabled && isSupabaseAuthConfigured());

  const choosePlan = async (plan: Exclude<PlanKey, 'free'>) => {
    setBillingError(null);
    setBillingMessage(null);
    if (!session) {
      onOpenAccount();
      return;
    }
    setBusyPlan(plan);
    try {
      if (entitlements?.subscriptionStatus) {
        await openBillingPortal();
      } else {
        await startCheckout(plan, annual ? 'year' : 'month');
      }
    } catch (cause) {
      setBillingError(cause instanceof Error ? cause.message : 'Could not start checkout.');
      setBusyPlan(null);
    }
  };

  const purchaseCredits = async (credits: '100' | '500' | '1500') => {
    setBillingError(null);
    setBillingMessage(null);
    if (!session) {
      onOpenAccount();
      return;
    }
    setBusyCreditPack(credits);
    try {
      await startCreditCheckout(credits);
    } catch (cause) {
      setBillingError(cause instanceof Error ? cause.message : 'Could not start credit checkout.');
      setBusyCreditPack(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-4 border-b border-white/[.07] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="section-label"><T message="Sonora membership" /></p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-.04em] text-white sm:text-3xl"><T message="Make room for your next record." /></h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-ink-400">Choose your connected-AI allowance. Every plan keeps the full local audio workspace available; subscriptions currently scale the number of authenticated AI assistant requests.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full border px-3 py-1.5 font-mono text-[9px] uppercase tracking-[.14em] ${billingReady ? 'border-accent/25 bg-accent/[.07] text-accent' : 'border-signal-amber/25 bg-signal-amber/[.07] text-signal-amber'}`}>{billingReady ? 'Billing configured' : 'Billing setup required'}</span>
          <button type="button" onClick={onOpenAccount} className="rounded-lg border border-white/[.1] px-3 py-2 text-xs text-ink-300 transition hover:border-accent/30 hover:text-white">{session ? session.user.email : 'Sign in / Create account'}</button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <SectionButton active={section === 'plans'} onClick={() => setSection('plans')}><T message="Plans & pricing" /></SectionButton>
        <SectionButton active={section === 'credits'} onClick={() => setSection('credits')}><T message="AI credits" /></SectionButton>
        <SectionButton active={section === 'marketplace'} onClick={() => setSection('marketplace')}><T message="Marketplace" /></SectionButton>
        <SectionButton active={section === 'partners'} onClick={() => setSection('partners')}><T message="Studios & partners" /></SectionButton>
      </div>

      <ScreenTransition transitionKey={section} className="min-h-0 sonora-pricing-panels-transition" enterDurationMs={260} exitDurationMs={180}>
      {section === 'plans' && (
        <section className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-white"><T message="Straightforward plans" /></h2>
              <p className="mt-1 text-xs text-ink-500">Illustrative launch pricing in euros. Final limits and VAT presentation should be confirmed before launch.</p>
            </div>
            <div className="inline-flex w-fit items-center gap-1 rounded-xl border border-white/[.08] bg-black/20 p-1">
              <button type="button" onClick={() => setAnnual(false)} className={`rounded-lg px-3 py-2 text-xs ${!annual ? 'bg-ink-700 text-white' : 'text-ink-500 hover:text-white'}`}><T message="Monthly" /></button>
              <button type="button" onClick={() => setAnnual(true)} className={`rounded-lg px-3 py-2 text-xs ${annual ? 'bg-accent text-[#10150a]' : 'text-ink-500 hover:text-white'}`}><T message="Yearly · 2 months free" /></button>
            </div>
          </div>

          <p className="text-2xs leading-relaxed text-ink-500">Plan differences currently apply to connected AI usage only. The full local audio engine, analysis, project editing and offline exports remain available on every plan; cloud project quotas and team entitlements are future work.</p>
          {billingError && <div role="alert" className="rounded-xl border border-signal-red/25 bg-signal-red/[.06] px-4 py-3 text-xs text-signal-red">{billingError}</div>}
          {billingMessage && <div role="status" className="rounded-xl border border-accent/20 bg-accent/[.06] px-4 py-3 text-xs text-accent">{billingMessage}</div>}
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {PLANS.map((plan) => {
              const price = annual ? plan.annual : plan.monthly;
              return (
                <article key={plan.key} className="relative flex flex-col rounded-2xl border border-white/[.08] bg-[#101318]/90 p-4 shadow-panel">
                  <div>
                    <p className="font-mono text-[9px] uppercase tracking-[.16em] text-ink-500">{plan.name}</p>
                    <h3 className="mt-2 text-xl font-semibold text-white">{plan.name}</h3>
                    <p className="mt-1 min-h-[42px] text-xs leading-5 text-ink-400">{plan.description}</p>
                    <div className="mt-4 flex items-baseline gap-1">
                      <span className="text-3xl font-semibold tracking-[-.05em] text-white">{price === 0 ? '€0' : money(price)}</span>
                      <span className="text-xs text-ink-500">/ month</span>
                    </div>
                    {annual && plan.key !== 'free' ? (
                      <p className="mt-1 text-2xs text-ink-500">{money(plan.annualTotal)} billed yearly</p>
                    ) : (
                      <p className="mt-1 text-2xs text-ink-500">{plan.key === 'free' ? 'No payment required' : 'Billed monthly'}</p>
                    )}
                  </div>
                  <div className="my-4 border-y border-white/[.07] py-3">
                    <p className="font-mono text-[9px] uppercase tracking-[.14em] text-ink-500"><T message="Included monthly AI allowance" /></p>
                    <p className="mt-1 text-sm font-medium text-white">{plan.credits}</p>
                  </div>
                  <ul className="mb-5 flex-1 space-y-2">
                    {plan.features.map((feature) => <li key={feature} className="flex gap-2 text-2xs leading-relaxed text-ink-300"><span className="text-accent">✓</span><span>{feature}</span></li>)}
                  </ul>
                  {plan.key === 'free' ? (
                    <div className="w-full rounded-lg border border-white/[.08] bg-white/[.025] px-3 py-2.5 text-center text-xs font-medium text-ink-400">{entitlements?.plan === 'free' ? 'Your current plan' : 'Free plan'}</div>
                  ) : (
                    <button
                      type="button"
                      disabled={!billingReady || busyPlan !== null}
                      onClick={() => void choosePlan(plan.key)}
                      className="w-full rounded-lg border border-white/[.1] bg-white/[.045] px-3 py-2.5 text-xs font-medium text-white transition hover:border-accent/35 disabled:cursor-not-allowed disabled:opacity-45"
                      title={!billingReady ? 'Configure Supabase and Stripe server credentials and all Price IDs to enable checkout.' : !session ? 'Sign in to subscribe.' : 'Continue to secure Stripe Checkout.'}
                    >
                      {busyPlan === plan.key ? 'Opening secure checkout…' : entitlements?.subscriptionStatus ? 'Manage subscription' : !billingReady ? 'Billing setup required' : session ? 'Choose ' + plan.name : 'Sign in to subscribe'}
                    </button>
                  )}
                </article>
              );
            })}
          </div>

          <div className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#101318]/80">
            <div className="border-b border-white/[.07] px-4 py-3"><h3 className="text-sm font-semibold text-white"><T message="Plan comparison" /></h3></div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                <thead><tr className="bg-white/[.025] text-ink-400"><th className="px-4 py-3 font-medium"><T message="Included" /></th><th className="px-3 py-3 font-medium"><T message="Free" /></th><th className="px-3 py-3 font-medium"><T message="Creator" /></th><th className="px-3 py-3 font-medium"><T message="Pro" /></th><th className="px-3 py-3 font-medium"><T message="Studio" /></th></tr></thead>
                <tbody>{COMPARISON.map((row) => <tr key={row[0]} className="border-t border-white/[.055]"><th className="px-4 py-2.5 font-medium text-ink-300">{row[0]}</th>{row.slice(1).map((value, i) => <td key={i} className="px-3 py-2.5 text-ink-400">{value}</td>)}</tr>)}</tbody>
              </table>
            </div>
          </div>
          {billingReady ? (
            <div className="rounded-xl border border-accent/20 bg-accent/[.05] px-3 py-2.5 text-2xs leading-relaxed text-accent">Supabase and Stripe are configured and billing has been explicitly enabled by the server. The paid entitlement currently enforced is the monthly connected-AI allowance; local DSP, projects and exports remain available on every plan. Subscription status is activated only after a verified Stripe webhook.</div>
          ) : (
            <StatusNote>Checkout stays disabled until Supabase Auth, server-only credentials, Stripe secrets, all six subscription Price IDs and the server-side SONORA_BILLING_ENABLED=true release switch are configured. Keep the switch false until test-mode webhook, refund and entitlement tests pass. The server enforces this switch independently of the UI.</StatusNote>
          )}
        </section>
      )}

      {section === 'credits' && (
        <section className="space-y-5">
          <div className="max-w-2xl"><p className="section-label">Usage-based AI</p><h2 className="mt-2 text-xl font-semibold text-white"><T message="Keep expensive AI work predictable." /></h2><p className="mt-2 text-sm leading-6 text-ink-400">One credit is charged for each authenticated connected-AI assistant request. Local audio analysis, playback, DSP processing and offline rendering do not consume AI credits.</p></div>
          <div className="grid gap-3 md:grid-cols-3">
            {CREDIT_PACKS.map((pack) => <article key={pack.credits} className="rounded-2xl border border-white/[.08] bg-[#101318] p-5"><p className="font-mono text-[9px] uppercase tracking-[.16em] text-ink-500">Top-up pack</p><div className="mt-3 flex items-baseline gap-2"><span className="text-3xl font-semibold text-white">{pack.credits}</span><span className="text-xs text-ink-500">credits</span></div><p className="mt-2 text-sm text-ink-300">{pack.price}</p><p className="mt-1 text-2xs text-ink-500">{pack.note}</p><button
            type="button"
            disabled={!billingStatus?.creditTopupsConfigured || !isSupabaseAuthConfigured() || busyCreditPack !== null}
            onClick={() => void purchaseCredits(pack.credits.replace(',', '') as '100' | '500' | '1500')}
            className="mt-5 w-full rounded-lg border border-white/[.08] bg-white/[.035] px-3 py-2 text-xs text-ink-300 transition hover:border-accent/30 hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
          >{busyCreditPack === pack.credits.replace(',', '') ? 'Opening checkout…' : billingStatus?.creditTopupsConfigured ? session ? 'Buy credits' : 'Sign in to buy' : 'Credit checkout setup required'}</button></article>)}
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-white/[.08] bg-[#101318] p-4"><h3 className="text-sm font-semibold text-white"><T message="What consumes credits today?" /></h3><ul className="mt-3 space-y-2 text-xs text-ink-400"><li>• Each connected AI assistant request</li><li>• AI explanations and processor proposals returned by the assistant</li><li>• Follow-up assistant requests that use analysis or tool results</li></ul></div>
            <div className="rounded-2xl border border-white/[.08] bg-[#101318] p-4"><h3 className="text-sm font-semibold text-white"><T message="What stays credit-free?" /></h3><ul className="mt-3 space-y-2 text-xs text-ink-400"><li>• Local audio import and playback</li><li>• Local analysis and Reference Match measurements</li><li>• Built-in DSP and processor editing</li><li>• Project editing and offline export</li></ul></div>
          </div>
          <StatusNote>Included monthly allowances are tracked on the server. Credit packs are fulfilled only after a verified Stripe payment webhook; configure the three credit-pack Price IDs to enable purchases. Local playback, DSP processing and offline rendering never consume AI credits.</StatusNote>
        </section>
      )}

      {section === 'marketplace' && (
        <section className="space-y-5">
          <div className="max-w-2xl"><p className="section-label">Beyond subscriptions</p><h2 className="mt-2 text-xl font-semibold text-white">A production marketplace around the studio.</h2><p className="mt-2 text-sm leading-6 text-ink-400">One-off purchases let customers add value when they need it, without forcing every service into a recurring plan.</p></div>
          <div className="grid gap-3 lg:grid-cols-3">
            {MARKET_ITEMS.map((item, index) => <article key={item.title} className="flex flex-col rounded-2xl border border-white/[.08] bg-[#101318] p-5"><p className="font-mono text-[9px] tracking-[.16em] text-accent">{item.tag}</p><h3 className="mt-4 text-lg font-semibold text-white">{item.title}</h3><p className="mt-2 flex-1 text-sm leading-6 text-ink-400">{item.copy}</p><div className="mt-5 border-t border-white/[.07] pt-4"><p className="text-sm font-medium text-white">{item.price}</p><p className="mt-1 text-2xs text-ink-500">{index === 0 ? 'Proposed one-time purchase' : 'Planned service · not orderable yet'}</p><button type="button" disabled className="mt-4 w-full cursor-not-allowed rounded-lg border border-white/[.08] bg-white/[.035] px-3 py-2 text-xs text-ink-500">Catalogue not connected</button></div></article>)}
          </div>
          <StatusNote>The marketplace is a product specification preview. No preset packs, engineers or courses are currently being sold through Sonora.</StatusNote>
        </section>
      )}

      {section === 'partners' && (
        <section className="space-y-5">
          <div className="max-w-2xl"><p className="section-label">Scale with your network</p><h2 className="mt-2 text-xl font-semibold text-white">Built for studios and creator partnerships.</h2><p className="mt-2 text-sm leading-6 text-ink-400">A future team tier and recurring affiliate programme can turn Sonora into a tool that grows through working producers and educators.</p></div>
          <div className="grid gap-3 lg:grid-cols-[1.05fr_.95fr]">
            <article className="rounded-2xl border border-white/[.08] bg-[#101318] p-5">
              <p className="font-mono text-[9px] tracking-[.16em] text-accent">STUDIO / TEAM</p>
              <h3 className="mt-3 text-xl font-semibold text-white">One workspace for a small production team.</h3>
              <div className="mt-4 flex items-baseline gap-2"><span className="text-3xl font-semibold text-white">€79–€149</span><span className="text-xs text-ink-500">/ month · proposed</span></div>
              <ul className="mt-5 space-y-2 text-xs text-ink-300"><li>✓ Multiple seats and role-based access</li><li>✓ Shared projects and version history</li><li>✓ Centralized billing and usage limits</li><li>✓ Shared preset collections</li><li>✓ Team-level administration</li></ul>
              <button type="button" disabled className="mt-6 w-full cursor-not-allowed rounded-lg border border-white/[.08] bg-white/[.035] px-3 py-2.5 text-xs text-ink-500">Team accounts not connected</button>
            </article>
            <article className="rounded-2xl border border-accent/25 bg-gradient-to-br from-accent/[.08] to-[#101318] p-5">
              <p className="font-mono text-[9px] tracking-[.16em] text-accent">SONORA PARTNERS</p>
              <h3 className="mt-3 text-xl font-semibold text-white">Earn by introducing producers to Sonora.</h3>
              <p className="mt-2 text-sm leading-6 text-ink-400">Proposed recurring commission tiers for educators, creators and strategic partners.</p>
              <div className="mt-5 space-y-3">
                {[['Standard affiliate','20% recurring'],['Creator partner','25% recurring'],['Strategic partner','30% recurring']].map(([label, rate]) => <div key={label} className="flex items-center justify-between border-b border-white/[.07] pb-2"><span className="text-xs text-ink-300">{label}</span><span className="text-xs font-semibold text-accent">{rate}</span></div>)}
              </div>
              <div className="mt-4 rounded-xl border border-white/[.08] bg-black/20 p-3"><p className="text-2xs leading-relaxed text-ink-400">Example only: 20% of a €24.90 Pro subscription is €4.98 per eligible paid month. Actual commission rules, attribution windows, refunds and payout terms must be defined before launch.</p></div>
              <button type="button" disabled className="mt-5 w-full cursor-not-allowed rounded-lg border border-accent/20 bg-accent/10 px-3 py-2.5 text-xs text-accent/60">Partner applications not connected</button>
            </article>
          </div>
          <StatusNote>Affiliate tracking, referral attribution, fraud checks, commission ledger and payouts are not active. Team seats also require sign-in and shared server-side project storage.</StatusNote>
        </section>
      )}
      </ScreenTransition>

      <footer className="flex flex-col gap-2 border-t border-white/[.07] pt-4 text-2xs leading-relaxed text-ink-600 sm:flex-row sm:items-center sm:justify-between">
        <span>Sonora Reference Studio · Commercial model preview</span>
        <span>Prices are proposed, not yet live offers. Confirm applicable VAT and terms before taking payments.</span>
      </footer>
    </div>
  );
}
