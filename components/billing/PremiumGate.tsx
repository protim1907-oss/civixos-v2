"use client";

import Link from "next/link";
import Sidebar from "@/components/layout/Sidebar";
import { Sparkles, Lock, Check } from "lucide-react";

// Full-page upgrade prompt shown when a non-premium citizen tries to open a
// premium feature while billing enforcement is on.
export default function PremiumGate({
  feature,
  perks = [
    "Direct chat with your representatives",
    "Unlimited survey participation",
    "Priority issue & town-hall alerts",
  ],
}: {
  feature: string;
  perks?: string[];
}) {
  return (
    <main className="min-h-screen bg-slate-100">
      <div className="flex min-h-screen">
        <Sidebar />
        <div className="min-w-0 flex-1 p-4 md:p-8">
          <div className="mx-auto max-w-xl">
            <div className="rounded-[28px] border border-slate-200 bg-white p-8 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50">
                <Lock className="h-6 w-6 text-blue-600" />
              </div>
              <h1 className="mt-5 text-2xl font-bold text-slate-900">
                {feature} is a member feature
              </h1>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Unlock it with Civix250 Lifetime Access — a one-time{" "}
                <span className="font-semibold text-slate-900">$39</span>, yours forever.
              </p>

              <ul className="mx-auto mt-6 max-w-sm space-y-2 text-left">
                {perks.map((perk) => (
                  <li key={perk} className="flex items-start gap-2 text-sm text-slate-700">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{perk}</span>
                  </li>
                ))}
              </ul>

              <Link
                href="/billing"
                className="mt-7 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                <Sparkles className="h-4 w-4" />
                See membership
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
