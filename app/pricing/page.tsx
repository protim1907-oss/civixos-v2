"use client";

import Link from "next/link";
import Sidebar from "@/components/layout/Sidebar";
import { Check, Sparkles, ArrowRight, ShieldCheck } from "lucide-react";

const EIN_NUMBER = "39-4801426";

type Tier = {
  key: string;
  name: string;
  tagline: string;
  price: string;
  cadence: string | null;
  features: string[];
  footnote: string;
  cta: { label: string; href: string } | null;
  highlight: boolean;
};

const TIERS: Tier[] = [
  {
    key: "civic",
    name: "Civic Member",
    tagline: "Tier 1",
    price: "Free",
    cadence: null,
    features: [
      "Register as a verified platform member",
      "Participate in every national survey",
      "Access published survey results",
      "Receive survey announcements",
    ],
    footnote: "Every citizen gets an equal voice, regardless of income.",
    cta: null,
    highlight: false,
  },
  {
    key: "supporting",
    name: "Supporting Member",
    tagline: "Tier 2",
    price: "$5",
    cadence: "/month",
    features: [
      "Everything in Civic Member",
      "Additional educational briefings",
      "Invitations to member webinars",
      "Expanded historical survey access & research tools",
    ],
    footnote: "Illustrative suggested contribution.",
    cta: { label: "Become a Supporting Member", href: "/donate" },
    highlight: true,
  },
  {
    key: "sustaining",
    name: "Sustaining Member",
    tagline: "Tier 3",
    price: "$15",
    cadence: "/month",
    features: [
      "Everything in Supporting Member",
      "Special educational events",
      "Expanded research & data-analysis tools",
      "Priority access to new district tools",
    ],
    footnote: "Illustrative suggested contribution.",
    cta: { label: "Become a Sustaining Member", href: "/donate" },
    highlight: false,
  },
];

export default function PricingPage() {
  return (
    <main className="min-h-screen bg-slate-100">
      <div className="flex min-h-screen">
        <Sidebar />

        <div className="min-w-0 flex-1 p-4 md:p-8">
          <div className="mx-auto max-w-6xl space-y-6">
            {/* Header */}
            <section className="relative overflow-hidden rounded-[28px] border border-slate-200 bg-white p-6 pl-8 shadow-sm before:absolute before:inset-y-0 before:left-0 before:w-2 before:bg-blue-500 md:p-8 md:pl-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">
                <Sparkles className="h-3.5 w-3.5" />
                Membership
              </div>
              <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-950 md:text-4xl">
                Every citizen gets an equal voice, regardless of income.
              </h1>
              <p className="mt-4 max-w-3xl text-base leading-7 text-slate-600">
                Every core tool on Civix250 is free, forever. Optional contributions keep the
                platform independent, ad-free, and accountable to citizens — not advertisers.
              </p>
            </section>

            {/* Tiers */}
            <section className="grid gap-6 lg:grid-cols-3 lg:items-stretch">
              {TIERS.map((tier) => (
                <div
                  key={tier.key}
                  className={`relative flex flex-col rounded-[28px] border bg-white p-6 shadow-sm md:p-7 ${
                    tier.highlight
                      ? "border-blue-300 ring-1 ring-blue-200 shadow-blue-500/10"
                      : "border-slate-200"
                  }`}
                >
                  {tier.highlight && (
                    <div className="absolute -top-3 left-6 rounded-full bg-blue-600 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white shadow">
                      Suggested
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
                      {tier.tagline}
                    </p>
                    {tier.price === "Free" && (
                      <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                        Free forever
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                    {tier.name}
                  </h2>

                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="text-4xl font-extrabold tracking-tight text-slate-950">
                      {tier.price}
                    </span>
                    {tier.cadence && (
                      <span className="text-sm font-semibold text-slate-400">{tier.cadence}</span>
                    )}
                  </div>

                  <ul className="mt-5 space-y-3 flex-1">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-3 text-sm leading-6 text-slate-700">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>

                  {tier.cta ? (
                    <Link
                      href={tier.cta.href}
                      className={`mt-6 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition ${
                        tier.highlight
                          ? "bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/25"
                          : "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
                      }`}
                    >
                      {tier.cta.label} <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <div className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-bold text-emerald-700">
                      <Check className="h-4 w-4" /> Included for every member
                    </div>
                  )}

                  <p className="mt-3 text-center text-xs text-slate-400">{tier.footnote}</p>
                </div>
              ))}
            </section>

            {/* Reassurance */}
            <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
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
                    b: `Civix250 operates as a nonprofit civic platform (EIN ${EIN_NUMBER}). Contributions fund the tools, not profit.`,
                  },
                ].map((item) => (
                  <div key={item.t} className="flex items-start gap-3">
                    <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
                    <div>
                      <p className="text-sm font-bold text-slate-900">{item.t}</p>
                      <p className="mt-1 text-sm leading-6 text-slate-600">{item.b}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
