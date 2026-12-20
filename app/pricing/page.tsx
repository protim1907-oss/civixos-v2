"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import { Check, Sparkles, ArrowRight, ShieldCheck, Crown, Loader2 } from "lucide-react";
import type { MembershipStatus, MembershipTier } from "@/lib/membership";

const EIN_NUMBER = "39-4801426";

// Zeffy monthly recurring forms (created in the Zeffy dashboard). Falls back to
// the general donation form if a tier-specific form isn't configured yet.
const ZEFFY_FALLBACK = process.env.NEXT_PUBLIC_ZEFFY_DONATION_URL || "/donate";
const ZEFFY_URLS: Record<MembershipTier, string> = {
  supporting: process.env.NEXT_PUBLIC_ZEFFY_SUPPORTING_URL || ZEFFY_FALLBACK,
  sustaining: process.env.NEXT_PUBLIC_ZEFFY_SUSTAINING_URL || ZEFFY_FALLBACK,
};
const ZEFFY_MANAGE_URL = process.env.NEXT_PUBLIC_ZEFFY_MANAGE_URL || "";

type Tier = {
  key: "civic" | MembershipTier;
  name: string;
  tagline: string;
  price: string;
  cadence: string | null;
  features: string[];
  footnote: string;
  rank: number; // 0 free, 1 supporting, 2 sustaining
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
    rank: 0,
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
    footnote: "Billed monthly · cancel anytime.",
    rank: 1,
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
    footnote: "Billed monthly · cancel anytime.",
    rank: 2,
  },
];

function fmtDate(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function PricingPage() {
  const [status, setStatus] = useState<MembershipStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/my-membership", { cache: "no-store" });
        if (!active) return;
        if (res.ok) {
          setStatus((await res.json()) as MembershipStatus);
        } else {
          setStatus(null); // not signed in, etc. — treat as non-member
        }
      } catch {
        if (active) setStatus(null);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const currentRank =
    status?.member && status.tier
      ? TIERS.find((t) => t.key === status.tier)?.rank ?? 0
      : 0;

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
                Every core tool on Civix250 is free, forever. Optional monthly memberships keep the
                platform independent, ad-free, and accountable to citizens — not advertisers.
              </p>
            </section>

            {/* Current membership banner */}
            {status?.member && status.tier && (
              <section className="flex flex-col gap-3 rounded-[28px] border border-emerald-200 bg-emerald-50 p-5 shadow-sm md:flex-row md:items-center md:justify-between md:p-6">
                <div className="flex items-start gap-3">
                  <Crown className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                  <div>
                    <p className="text-base font-bold text-emerald-900">
                      You're a {status.tierName} — thank you for sustaining Civix250.
                    </p>
                    <p className="mt-1 text-sm text-emerald-800">
                      ${status.monthly}/month{status.since ? ` · member since ${fmtDate(status.since)}` : ""}
                      {status.nextChargeAround ? ` · next contribution around ${fmtDate(status.nextChargeAround)}` : ""}
                    </p>
                  </div>
                </div>
                <ManageLink className="shrink-0" />
              </section>
            )}

            {/* Tiers */}
            <section className="grid gap-6 lg:grid-cols-3 lg:items-stretch">
              {TIERS.map((tier) => {
                const isCurrent = status?.member && status.tier === tier.key;
                const includedInHigherPlan =
                  status?.member && tier.rank > 0 && tier.rank < currentRank;
                const isUpgrade = status?.member && tier.rank > currentRank;
                const highlight = tier.key === "supporting" && !status?.member;

                return (
                  <div
                    key={tier.key}
                    className={`relative flex flex-col rounded-[28px] border bg-white p-6 shadow-sm md:p-7 ${
                      isCurrent
                        ? "border-emerald-300 ring-2 ring-emerald-200"
                        : highlight
                        ? "border-blue-300 ring-1 ring-blue-200 shadow-blue-500/10"
                        : "border-slate-200"
                    }`}
                  >
                    {isCurrent && (
                      <div className="absolute -top-3 left-6 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white shadow">
                        Current plan
                      </div>
                    )}
                    {!isCurrent && highlight && (
                      <div className="absolute -top-3 left-6 rounded-full bg-blue-600 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white shadow">
                        Suggested
                      </div>
                    )}

                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">
                        {tier.tagline}
                      </p>
                      {tier.key === "civic" && (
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

                    {/* CTA */}
                    <div className="mt-6">
                      {tier.key === "civic" ? (
                        <div className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-bold text-emerald-700">
                          <Check className="h-4 w-4" /> Included for every member
                        </div>
                      ) : loading ? (
                        <div className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-400">
                          <Loader2 className="h-4 w-4 animate-spin" /> Loading…
                        </div>
                      ) : isCurrent ? (
                        <div className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-bold text-emerald-700">
                          <Check className="h-4 w-4" /> Your current plan
                        </div>
                      ) : includedInHigherPlan ? (
                        <div className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-500">
                          Included in your membership
                        </div>
                      ) : (
                        <a
                          href={ZEFFY_URLS[tier.key as MembershipTier]}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition ${
                            tier.key === "sustaining"
                              ? "bg-slate-900 text-white hover:bg-slate-800"
                              : "bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/25"
                          }`}
                        >
                          {isUpgrade ? `Upgrade to ${tier.name}` : `Become a ${tier.name}`}{" "}
                          <ArrowRight className="h-4 w-4" />
                        </a>
                      )}
                    </div>

                    <p className="mt-3 text-center text-xs text-slate-400">{tier.footnote}</p>
                  </div>
                );
              })}
            </section>

            {/* Activation + manage note */}
            {!status?.member && (
              <p className="text-center text-sm text-slate-500">
                Memberships are billed securely through Zeffy. Your membership activates within an
                hour of your first monthly contribution, and you can cancel anytime.
              </p>
            )}

            {/* Reassurance */}
            <section className="rounded-[28px] border border-slate-200 bg-white p-6 shadow-sm md:p-8">
              <div className="grid gap-6 md:grid-cols-3">
                {[
                  {
                    t: "Free is the real plan",
                    b: "Surveys, your representatives, district analytics, and the community feed are free for every verified citizen — no membership required.",
                  },
                  {
                    t: "Memberships are optional",
                    b: "Paid tiers sustain independent civic infrastructure. Your voice is never weighted by what you pay — a free member counts exactly the same.",
                  },
                  {
                    t: "Nonprofit & transparent",
                    b: `Civix250 operates as a nonprofit civic platform (EIN ${EIN_NUMBER}). Monthly contributions fund the tools, not profit.`,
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

function ManageLink({ className = "" }: { className?: string }) {
  if (ZEFFY_MANAGE_URL) {
    return (
      <a
        href={ZEFFY_MANAGE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-white px-5 py-2.5 text-sm font-bold text-emerald-700 hover:bg-emerald-50 transition ${className}`}
      >
        Manage membership <ArrowRight className="h-4 w-4" />
      </a>
    );
  }
  return (
    <p className={`text-xs text-emerald-800 ${className}`}>
      Manage or cancel anytime from the link in your Zeffy receipt email.
    </p>
  );
}
