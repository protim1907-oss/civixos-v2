"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo } from "react";

const Arrow = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
  </svg>
);

const Check = () => (
  <svg className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
  </svg>
);

type Tier = {
  key: string;
  name: string;
  tagline: string;
  price: string;
  cadence: string | null;
  badge: string | null;
  features: string[];
  footnote: string;
  cta: string;
  href: "signup" | "donate";
  highlight: boolean;
};

const TIERS: Tier[] = [
  {
    key: "civic",
    name: "Civic Member",
    tagline: "Tier 1",
    price: "Free",
    cadence: null,
    badge: "Free forever",
    features: [
      "Register as a verified platform member",
      "Participate in every national survey",
      "Access published survey results",
      "Receive survey announcements",
    ],
    footnote: "Every citizen gets an equal voice, regardless of income.",
    cta: "Register free",
    href: "signup",
    highlight: false,
  },
  {
    key: "supporting",
    name: "Supporting Member",
    tagline: "Tier 2",
    price: "$5",
    cadence: "/month",
    badge: "Suggested",
    features: [
      "Everything in Civic Member",
      "Additional educational briefings",
      "Invitations to member webinars",
      "Expanded historical survey access & research tools",
    ],
    footnote: "Illustrative suggested contribution.",
    cta: "Become a Supporting Member",
    href: "donate",
    highlight: true,
  },
  {
    key: "sustaining",
    name: "Sustaining Member",
    tagline: "Tier 3",
    price: "$15",
    cadence: "/month",
    badge: null,
    features: [
      "Everything in Supporting Member",
      "Special educational events",
      "Expanded research & data-analysis tools",
      "Priority access to new district tools",
    ],
    footnote: "Illustrative suggested contribution.",
    cta: "Become a Sustaining Member",
    href: "donate",
    highlight: false,
  },
];

export default function PricingPage() {
  const searchParams = useSearchParams();

  // Carry any ad attribution (utm_* / fbclid / gclid) through to the
  // destination so the pricing page doesn't break conversion tracking.
  const qs = useMemo(() => {
    const out = new URLSearchParams();
    searchParams.forEach((value, key) => {
      if (key.startsWith("utm_") || key === "fbclid" || key === "gclid") out.set(key, value);
    });
    const s = out.toString();
    return s ? `?${s}` : "";
  }, [searchParams]);

  const hrefFor = (href: "signup" | "donate") => `/${href}${qs}`;

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        .pr * { font-family: 'Inter', sans-serif; }
        .pr-hero {
          background:
            radial-gradient(1100px 520px at 85% -10%, rgba(185,28,28,.30), transparent 60%),
            radial-gradient(900px 480px at 5% 120%, rgba(29,78,216,.28), transparent 60%),
            linear-gradient(160deg,#0b1220 0%,#0f172a 46%,#111f3d 100%);
        }
        .pr-stripe {
          height: 10px;
          background: linear-gradient(90deg,#b91c1c 0 34%,#e2e8f0 34% 42%,#1d4ed8 42% 100%);
        }
        .pr-gold { color: #f6c343; }
      `}</style>

      <div className="pr min-h-screen bg-white text-slate-900">
        {/* NAV */}
        <nav className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-5 h-16 flex items-center justify-between">
            <Link href="/" className="text-2xl font-black tracking-tight">
              <span className="text-slate-900">Civix</span><span className="text-red-700">250</span>
            </Link>
            <div className="flex items-center gap-3">
              <Link href={hrefFor("signup")} className="inline-flex items-center gap-2 rounded-full bg-red-700 px-5 py-2 text-sm font-bold text-white hover:bg-red-800 transition shadow-lg shadow-red-700/30">
                Register <Arrow />
              </Link>
            </div>
          </div>
        </nav>

        {/* HERO */}
        <section className="pr-hero text-white">
          <div className="mx-auto max-w-6xl px-5 py-16 md:py-24 text-center">
            <p className="text-sm font-extrabold uppercase tracking-[0.16em] text-red-400">
              Membership
            </p>
            <h1 className="mt-4 text-4xl md:text-5xl lg:text-6xl font-extrabold leading-[1.05] tracking-tight max-w-4xl mx-auto">
              Every citizen gets an <span className="pr-gold">equal voice</span> — regardless of income.
            </h1>
            <p className="mt-6 text-lg md:text-xl text-slate-300 leading-relaxed max-w-2xl mx-auto">
              Every core tool on Civix250 is free, forever. Optional contributions keep the
              platform independent, ad-free, and accountable to citizens — not advertisers.
            </p>
          </div>
        </section>

        <div className="pr-stripe" />

        {/* TIERS */}
        <section className="mx-auto max-w-6xl px-5 py-16 md:py-20">
          <div className="grid gap-6 lg:grid-cols-3 lg:items-stretch">
            {TIERS.map((tier) => (
              <div
                key={tier.key}
                className={`relative flex flex-col rounded-3xl border bg-white p-7 md:p-8 ${
                  tier.highlight
                    ? "border-red-200 shadow-xl shadow-red-700/10 ring-1 ring-red-100"
                    : "border-slate-200 shadow-sm"
                }`}
              >
                {tier.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-red-700 px-4 py-1 text-xs font-bold uppercase tracking-wide text-white shadow">
                    Suggested
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
                    {tier.tagline}
                  </p>
                  {tier.badge && !tier.highlight && (
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                      {tier.badge}
                    </span>
                  )}
                </div>

                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">
                  {tier.name}
                </h2>

                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl md:text-5xl font-extrabold tracking-tight text-slate-950">
                    {tier.price}
                  </span>
                  {tier.cadence && (
                    <span className="text-base font-semibold text-slate-400">{tier.cadence}</span>
                  )}
                </div>

                <ul className="mt-6 space-y-3 flex-1">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-[15px] leading-6 text-slate-700">
                      <Check />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href={hrefFor(tier.href)}
                  className={`mt-7 inline-flex items-center justify-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold transition ${
                    tier.highlight
                      ? "bg-red-700 text-white hover:bg-red-800 shadow-lg shadow-red-700/30"
                      : tier.href === "signup"
                      ? "bg-slate-900 text-white hover:bg-slate-800"
                      : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  {tier.cta} <Arrow />
                </Link>

                <p className="mt-3 text-center text-xs text-slate-400">{tier.footnote}</p>
              </div>
            ))}
          </div>

          {/* REASSURANCE */}
          <div className="mt-14 rounded-3xl border border-slate-200 bg-slate-50 p-7 md:p-9">
            <div className="grid gap-6 md:grid-cols-3">
              {[
                {
                  t: "Free is the real plan",
                  b: "Surveys, your representatives, district analytics, and the community feed are free for every verified citizen — no tier required.",
                },
                {
                  t: "Contributions are optional",
                  b: "The paid tiers are suggested contributions that sustain independent civic infrastructure. Your voice is never weighted by what you pay.",
                },
                {
                  t: "Nonprofit & transparent",
                  b: "Civix250 operates as a nonprofit civic platform (EIN 39-4801426). Contributions fund the tools, not profit.",
                },
              ].map((item) => (
                <div key={item.t}>
                  <p className="text-sm font-bold text-slate-900">{item.t}</p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{item.b}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-8 text-center text-sm text-slate-500">
            Ready to be counted?{" "}
            <Link href={hrefFor("signup")} className="font-semibold text-red-700 hover:text-red-800">
              Register free
            </Link>{" "}
            and confirm your congressional district in minutes.
          </p>
        </section>

        {/* FOOTER */}
        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-5 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <Link href="/" className="text-xl font-black tracking-tight">
              <span className="text-slate-900">Civix</span><span className="text-red-700">250</span>
            </Link>
            <p className="text-sm text-slate-500">
              America's Civic Engagement Platform · Every district. Every voice.
            </p>
          </div>
        </footer>
      </div>
    </>
  );
}
