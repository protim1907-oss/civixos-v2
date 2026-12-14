"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo } from "react";

// Default campaign attribution for this landing page. Any utm_* (or fbclid)
// present on the incoming URL overrides these, so the Facebook ad's own UTMs
// win and still flow through to /signup for conversion attribution.
const DEFAULT_UTMS: Record<string, string> = {
  utm_source: "facebook",
  utm_medium: "paid_social",
  utm_campaign: "national_survey",
  utm_content: "your_district_your_voice",
};

const Arrow = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
  </svg>
);

const steps = [
  {
    k: "01",
    title: "Join Our Platform",
    body: "Verify your congressional district. Registration confirms you as a registered voter in your district — your address is used only to find your district, never shared.",
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    k: "02",
    title: "Take the Survey",
    body: "Share your views on the national survey question and the issues that matter in your district. Every response is counted and reported by district.",
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
      </svg>
    ),
  },
  {
    k: "03",
    title: "Help Shape Policy",
    body: "Make your voice count. District-level results give you and your neighbors a verified, organized signal to bring directly to your representatives.",
    icon: (
      <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M10.34 15.84c-.688-.06-1.386-.09-2.09-.09H7.5a4.5 4.5 0 110-9h.75c.704 0 1.402-.03 2.09-.09m0 9.18c.253.962.584 1.892.985 2.783.247.55.06 1.21-.463 1.511l-.657.38c-.551.318-1.26.117-1.527-.461a20.845 20.845 0 01-1.44-4.282m3.102.069a18.03 18.03 0 01-.59-4.59c0-1.586.205-3.124.59-4.59m0 9.18a23.848 23.848 0 018.835 2.535M10.34 6.66a23.847 23.847 0 008.835-2.535m0 0A23.74 23.74 0 0018.795 3m.38 1.125a23.91 23.91 0 011.014 5.395m-1.014 8.855c-.118.38-.245.754-.38 1.125m.38-1.125a23.91 23.91 0 001.014-5.395m0-3.46c.495.413.811 1.035.811 1.73 0 .695-.316 1.317-.811 1.73m0-3.46a24.347 24.347 0 010 3.46" />
      </svg>
    ),
  },
];

export default function SurveyLanding() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Merge defaults with any incoming utm_* / fbclid, then build the signup URL
  // so attribution carries all the way to the conversion.
  const signupHref = useMemo(() => {
    const out = new URLSearchParams();
    Object.entries(DEFAULT_UTMS).forEach(([k, v]) => out.set(k, v));
    searchParams.forEach((value, key) => {
      if (key.startsWith("utm_") || key === "fbclid" || key === "gclid") out.set(key, value);
    });
    const qs = out.toString();
    return qs ? `/signup?${qs}` : "/signup";
  }, [searchParams]);

  const loginHref = "/login";

  // Whole-section click → register. Inner links call stopPropagation so an
  // explicit button or "Log In" still goes exactly where it should.
  const goSignup = () => router.push(signupHref);
  const sectionClickProps = {
    onClick: goSignup,
    role: "link" as const,
    tabIndex: 0,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        goSignup();
      }
    },
    "aria-label": "Register for the National Congressional District Survey",
  };
  const stop = (e: React.MouseEvent) => e.stopPropagation();

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        .ns * { font-family: 'Inter', sans-serif; }
        .ns-hero {
          background:
            radial-gradient(1100px 520px at 85% -10%, rgba(185,28,28,.30), transparent 60%),
            radial-gradient(900px 480px at 5% 110%, rgba(29,78,216,.28), transparent 60%),
            linear-gradient(160deg,#0b1220 0%,#0f172a 46%,#111f3d 100%);
        }
        .ns-stripe {
          height: 10px;
          background: linear-gradient(90deg,#b91c1c 0 34%,#e2e8f0 34% 42%,#1d4ed8 42% 100%);
        }
        .ns-gold { color: #f6c343; }
        .ns-click { cursor: pointer; }
        .ns-click:focus-visible { outline: 3px solid #f6c343; outline-offset: -3px; }
      `}</style>

      <div className="ns min-h-screen bg-white text-slate-900">
        {/* NAV (not part of the clickable ad area) */}
        <nav className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-5 h-16 flex items-center justify-between">
            <Link href="/" className="text-2xl font-black tracking-tight">
              <span className="text-slate-900">Civix</span><span className="text-red-700">250</span>
            </Link>
            <div className="flex items-center gap-3">
              <Link href={loginHref} className="hidden sm:inline-flex items-center rounded-full border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition">
                Log In
              </Link>
              <Link href={signupHref} className="inline-flex items-center gap-2 rounded-full bg-red-700 px-5 py-2 text-sm font-bold text-white hover:bg-red-800 transition shadow-lg shadow-red-700/30">
                Register <Arrow />
              </Link>
            </div>
          </div>
        </nav>

        {/* HERO — whole block clickable */}
        <section {...sectionClickProps} className="ns-hero ns-click text-white">
          <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
            <p className="text-sm font-extrabold uppercase tracking-[0.16em] text-red-400">
              The National Congressional District Survey Program
            </p>
            <h1 className="mt-4 text-5xl md:text-6xl lg:text-7xl font-extrabold leading-[1.02] tracking-tight max-w-4xl">
              Your District. <span className="ns-gold">Your Voice.</span> Your America.
            </h1>
            <p className="mt-6 text-xl md:text-2xl text-slate-300 leading-relaxed max-w-2xl">
              One national survey across every congressional district — verify your district, share your
              views, and help shape the policy conversation.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link href={signupHref} onClick={stop} className="inline-flex items-center gap-2 rounded-full bg-red-700 px-8 py-4 text-base font-bold text-white hover:bg-red-800 transition shadow-lg shadow-red-700/40">
                Join. Register. Be Heard. <Arrow />
              </Link>
              <Link href={loginHref} onClick={stop} className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-8 py-4 text-base font-bold text-white hover:bg-white/10 transition">
                Log In
              </Link>
            </div>
            <p className="mt-6 text-sm text-slate-400">
              Free for citizens · No credit card required · Your address is used only to confirm your district — never shared.
            </p>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { n: "435", l: "Congressional Districts" },
                { n: "50", l: "States" },
                { n: "1", l: "National Survey" },
              ].map((s) => (
                <div key={s.l} className="rounded-2xl border border-white/15 bg-white/5 px-6 py-5 text-center">
                  <div className="text-4xl md:text-5xl font-black ns-gold leading-none">{s.n}</div>
                  <div className="mt-2 text-sm font-semibold uppercase tracking-wide text-slate-300">{s.l}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="ns-stripe" />
        </section>

        {/* FEATURED SURVEY TOPIC — whole block clickable */}
        <section {...sectionClickProps} className="ns-click py-20 md:py-24 px-5 bg-slate-50 border-b border-slate-200">
          <div className="mx-auto max-w-4xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-red-700 px-4 py-1.5 text-xs font-extrabold uppercase tracking-widest text-white">
              Survey Topic
            </div>
            <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-8 md:p-10 shadow-sm border-l-4 border-l-blue-700">
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-950 leading-tight">
                Should Congressional Representation Be Based on Citizens Rather Than All Residents?
              </h2>
              <p className="mt-5 text-lg text-slate-600 leading-relaxed">
                It&apos;s one of the most consequential questions in American representation — and we want to
                know where your district stands. There&apos;s no &quot;right&quot; answer here; the survey simply
                records what citizens across the country actually think, district by district.
              </p>
              <p className="mt-4 text-xl font-bold text-red-700">Your opinion matters.</p>
              <div className="mt-8">
                <Link href={signupHref} onClick={stop} className="inline-flex items-center gap-2 rounded-full bg-blue-700 px-7 py-3.5 text-base font-bold text-white hover:bg-blue-800 transition shadow-lg shadow-blue-700/30">
                  Take the Survey <Arrow />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* HOW IT WORKS — whole block clickable */}
        <section {...sectionClickProps} className="ns-click py-20 md:py-24 px-5">
          <div className="mx-auto max-w-6xl">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-widest text-blue-700 mb-3">How it works</p>
              <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-slate-950">
                Three steps to make your voice count
              </h2>
              <p className="mt-4 text-lg text-slate-600 leading-relaxed">
                Civix250 turns your voter registration into a verified, district-based signal — and
                organized citizen power, in your district and across the country.
              </p>
            </div>

            <div className="mt-12 grid sm:grid-cols-3 gap-6">
              {steps.map((p) => (
                <div key={p.k} className="rounded-3xl border border-slate-200 bg-slate-50 p-7">
                  <div className="flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-700 text-white">
                    {p.icon}
                  </div>
                  <div className="mt-4 text-xs font-black text-red-700/80 select-none tracking-widest">STEP {p.k}</div>
                  <h3 className="mt-1 text-xl font-bold text-slate-900">{p.title}</h3>
                  <p className="mt-2 text-slate-600 leading-relaxed">{p.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA — whole block clickable */}
        <section {...sectionClickProps} className="ns-click bg-slate-950 text-white px-5 py-20 md:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-sm font-bold uppercase tracking-widest text-red-400 mb-4">A more informed citizenry · A stronger democracy</p>
            <h2 className="text-4xl md:text-5xl font-extrabold tracking-tight">
              Join. Register. Make your voice heard.
            </h2>
            <p className="mt-5 text-xl text-slate-400 leading-relaxed">
              Register in minutes, verify your congressional district, and add your voice to the national survey today.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
              <Link href={signupHref} onClick={stop} className="inline-flex items-center justify-center gap-2 rounded-full bg-red-700 px-8 py-4 text-base font-bold text-white hover:bg-red-800 transition shadow-lg shadow-red-700/40">
                Register Now <Arrow />
              </Link>
              <Link href={loginHref} onClick={stop} className="inline-flex items-center justify-center gap-2 rounded-full border border-white/25 bg-transparent px-8 py-4 text-base font-bold text-white hover:bg-white/10 transition">
                Log In
              </Link>
            </div>
          </div>
        </section>

        {/* FOOTER (not part of the clickable ad area) */}
        <footer className="bg-slate-950 border-t border-slate-800 py-10 px-5 text-slate-400">
          <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
            <Link href="/" className="text-lg font-black tracking-tight">
              <span className="text-white">Civix</span><span className="text-red-500">250</span>
            </Link>
            <p className="text-xs text-slate-500 text-center">
              This platform does not represent any political party, candidate, or campaign. Your address is
              used solely to confirm your congressional district.
            </p>
            <div className="flex gap-6 text-sm">
              <Link href="/legal#privacy" className="hover:text-white transition">Privacy</Link>
              <Link href="/legal#terms" className="hover:text-white transition">Terms</Link>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}
