"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Sidebar from "@/components/layout/Sidebar";
import {
  Sparkles,
  Check,
  ShieldCheck,
  Infinity as InfinityIcon,
  CreditCard,
  Lock,
  Building2,
} from "lucide-react";

const LIFETIME_PRICE = "$39";
const SALES_EMAIL = process.env.NEXT_PUBLIC_SALES_EMAIL || "hello@civix250.ai";

type Plan = {
  tier: string;
  price: string;
  priceNote: string;
  forWho: string;
  unlocks: string[];
  // checkout plan id, "free" (no checkout), or "enterprise" (contact sales)
  action: "free" | "lifetime" | "official" | "pro" | "enterprise";
  ctaLabel?: string;
  highlight?: boolean;
};

const CITIZEN_PLANS: Plan[] = [
  {
    tier: "Free",
    price: "$0",
    priceNote: "Always free",
    forWho: "Every citizen getting started in their district.",
    action: "free",
    unlocks: [
      "Your local district feed",
      "Find & view your representatives",
      "Vote on Policy-Pulse surveys",
      "Follow community issues",
    ],
  },
  {
    tier: "Lifetime",
    price: LIFETIME_PRICE,
    priceNote: "One-time · no recurring fees",
    forWho: "Engaged citizens who want their full voice — forever.",
    action: "lifetime",
    ctaLabel: `Get Lifetime — ${LIFETIME_PRICE}`,
    highlight: true,
    unlocks: [
      "Everything in Free",
      "Direct chat with your representatives",
      "Unlimited survey participation",
      "Priority issue & town-hall alerts",
      "Early access to new features",
      "Founding Supporter badge",
    ],
  },
];

const ORG_PLANS: Plan[] = [
  {
    tier: "Official",
    price: "$49",
    priceNote: "per month",
    forWho: "A single rep or office.",
    action: "official",
    ctaLabel: "Start Official",
    unlocks: ["Claim your profile", "Constituent messaging", "Basic sentiment"],
  },
  {
    tier: "Pro / Campaign",
    price: "$149",
    priceNote: "per month",
    forWho: "Campaigns and organizations.",
    action: "pro",
    ctaLabel: "Start Pro",
    highlight: true,
    unlocks: [
      "Launch Policy-Pulse surveys",
      "District analytics",
      "Unlimited constituent chat",
      "Priority alerts",
      "Data export",
    ],
  },
  {
    tier: "Government / Enterprise",
    price: "Custom",
    priceNote: "Talk to us",
    forWho: "Multi-district offices and agencies.",
    action: "enterprise",
    ctaLabel: "Contact sales",
    unlocks: ["Team seats", "Multiple districts", "API access", "White-label", "SLA"],
  },
];

function BillingContent() {
  const searchParams = useSearchParams();
  const [notice, setNotice] = useState("");
  const [busyPlan, setBusyPlan] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get("success") === "1") {
      setNotice(
        "🎉 Payment received! Your upgrade is being activated — it usually appears within a minute."
      );
    } else if (searchParams.get("canceled") === "1") {
      setNotice("Checkout was canceled. No charge was made — you can upgrade any time.");
    }
  }, [searchParams]);

  async function startCheckout(plan: Plan) {
    if (plan.action === "free") return;
    if (plan.action === "enterprise") {
      window.location.href = `mailto:${SALES_EMAIL}?subject=${encodeURIComponent(
        "Civix250 Government / Enterprise inquiry"
      )}`;
      return;
    }

    setNotice("");
    setBusyPlan(plan.action);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: plan.action }),
      });
      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        window.location.href = "/login?next=/billing";
        return;
      }
      if (!res.ok || !data?.url) {
        setNotice(
          data?.error ||
            "Secure checkout is being finalized — you'll be able to upgrade here shortly."
        );
        setBusyPlan(null);
        return;
      }
      window.location.href = data.url;
    } catch {
      setNotice("Something went wrong starting checkout. Please try again.");
      setBusyPlan(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-[28px] border border-slate-200 bg-white p-6 pl-8 shadow-sm before:absolute before:inset-y-0 before:left-0 before:w-2 before:bg-blue-500 md:p-8 md:pl-10">
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-blue-700">
              <Sparkles className="h-3.5 w-3.5" />
              Civix250 Membership
            </div>
            <h1 className="mt-5 text-3xl font-bold tracking-tight text-slate-950 md:text-5xl">
              Unlock your full voice in democracy.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
              Civix250 is free for every citizen. Upgrade once to{" "}
              <span className="font-semibold text-slate-900">Lifetime Access</span> and keep direct
              representative chat, unlimited surveys, and priority alerts — forever, with no
              subscription.
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 text-center">
            <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Lifetime Access
            </p>
            <div className="mt-2 flex items-end justify-center gap-1">
              <span className="text-5xl font-extrabold tracking-tight text-slate-950">
                {LIFETIME_PRICE}
              </span>
              <span className="mb-1 text-sm font-medium text-slate-500">one-time</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">Pay once. Yours forever.</p>
            <button
              onClick={() => startCheckout(CITIZEN_PLANS[1])}
              disabled={busyPlan === "lifetime"}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
            >
              <CreditCard className="h-4 w-4" />
              {busyPlan === "lifetime" ? "Starting…" : `Get Lifetime Access — ${LIFETIME_PRICE}`}
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <Lock className="h-3 w-3" /> Secure checkout
            </p>
          </div>
        </div>
      </section>

      {notice ? (
        <div className="rounded-2xl border border-blue-200 bg-blue-50 px-5 py-4 text-sm text-blue-800">
          {notice}
        </div>
      ) : null}

      {/* Citizen plans */}
      <TierTable
        title="For citizens"
        subtitle="Start free. Upgrade to Lifetime whenever you're ready."
        plans={CITIZEN_PLANS}
        busyPlan={busyPlan}
        onChoose={startCheckout}
      />

      {/* Official / organization plans */}
      <TierTable
        title="For officials & organizations"
        subtitle="Reach constituents, run surveys, and measure sentiment at scale."
        icon={Building2}
        plans={ORG_PLANS}
        busyPlan={busyPlan}
        onChoose={startCheckout}
      />

      {/* Reassurance */}
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          {
            icon: InfinityIcon,
            title: "Pay once, keep forever",
            body: "Lifetime Access has no monthly bills or renewals — it stays with your account.",
          },
          {
            icon: ShieldCheck,
            title: "Your data stays private",
            body: "Your address and activity are never sold or shared with campaigns.",
          },
          {
            icon: Lock,
            title: "Secure checkout",
            body: "Payments are processed by Stripe. We never see or store your card.",
          },
        ].map((item) => (
          <div key={item.title} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
            <item.icon className="h-5 w-5 text-blue-600" />
            <p className="mt-3 text-sm font-semibold text-slate-900">{item.title}</p>
            <p className="mt-1 text-sm leading-6 text-slate-600">{item.body}</p>
          </div>
        ))}
      </section>

      <p className="pb-4 text-center text-xs text-slate-400">
        Questions about billing?{" "}
        <Link href="/legal" className="font-medium text-blue-600 underline">
          See our terms
        </Link>
        .
      </p>
    </div>
  );
}

function TierTable({
  title,
  subtitle,
  icon: Icon,
  plans,
  busyPlan,
  onChoose,
}: {
  title: string;
  subtitle: string;
  icon?: React.ComponentType<{ className?: string }>;
  plans: Plan[];
  busyPlan: string | null;
  onChoose: (plan: Plan) => void;
}) {
  return (
    <section className="overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-6 py-5 md:px-8">
        <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
          {Icon ? <Icon className="h-5 w-5 text-slate-500" /> : null}
          {title}
        </h2>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] border-collapse text-left">
          <thead>
            <tr className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th scope="col" className="px-6 py-4 md:px-8">Tier</th>
              <th scope="col" className="px-6 py-4">Price</th>
              <th scope="col" className="px-6 py-4">For</th>
              <th scope="col" className="px-6 py-4">Unlocks</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 align-top">
            {plans.map((plan) => (
              <tr key={plan.tier} className={plan.highlight ? "bg-blue-50/40" : "bg-white"}>
                <td className="px-6 py-6 md:px-8">
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-slate-900">{plan.tier}</span>
                    {plan.highlight ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                        Best value
                      </span>
                    ) : null}
                  </div>
                </td>

                <td className="px-6 py-6">
                  <div className="text-2xl font-extrabold tracking-tight text-slate-950">
                    {plan.price}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">{plan.priceNote}</div>
                </td>

                <td className="px-6 py-6">
                  <p className="max-w-[16rem] text-sm leading-6 text-slate-600">{plan.forWho}</p>
                </td>

                <td className="px-6 py-6">
                  <ul className="space-y-2">
                    {plan.unlocks.map((feature) => (
                      <li key={feature} className="flex items-start gap-2 text-sm text-slate-700">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                  {plan.action === "free" ? (
                    <span className="mt-4 inline-block text-xs font-medium text-slate-400">
                      No payment needed
                    </span>
                  ) : (
                    <button
                      onClick={() => onChoose(plan)}
                      disabled={busyPlan === plan.action}
                      className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                    >
                      {plan.action === "enterprise" ? (
                        <Building2 className="h-4 w-4" />
                      ) : (
                        <CreditCard className="h-4 w-4" />
                      )}
                      {busyPlan === plan.action ? "Starting…" : plan.ctaLabel}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function BillingPage() {
  return (
    <main className="min-h-screen bg-slate-100">
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="min-w-0 flex-1 p-4 md:p-8">
          <Suspense fallback={<div className="p-8 text-sm text-slate-500">Loading…</div>}>
            <BillingContent />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
