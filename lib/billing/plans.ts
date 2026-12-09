// Central billing/plan definitions shared by the billing page, the Zeffy sync,
// and feature-gating. Payments run through Zeffy hosted forms (one per paid
// tier); the plan is granted server-side by /api/zeffy-sync matching the payer's
// email + the form to a profile.

export type PlanId = "free" | "lifetime" | "official" | "pro" | "enterprise";

// Paid tiers that have a Zeffy form (Enterprise is sold manually; Free needs no
// payment).
export type PaidPlan = "lifetime" | "official" | "pro";
export const PAID_PLANS: PaidPlan[] = ["lifetime", "official", "pro"];

// Server-only: env var holding a keyword to match against a Zeffy payment's
// description so the sync can tell which tier a gift paid for. e.g.
// ZEFFY_LIFETIME_MATCH="Lifetime" when the Zeffy form is titled "… Lifetime …".
export const ZEFFY_PLAN_MATCH_ENV: Record<PaidPlan, string> = {
  lifetime: "ZEFFY_LIFETIME_MATCH",
  official: "ZEFFY_OFFICIAL_MATCH",
  pro: "ZEFFY_PRO_MATCH",
};

// Does a plan grant premium citizen features (direct rep chat, unlimited
// surveys, priority alerts)? Lifetime and every paid org tier do.
export function hasPremium(plan: string | null | undefined): boolean {
  return plan === "lifetime" || plan === "official" || plan === "pro" || plan === "enterprise";
}

// Master switch for enforcement. While false (default), the paywall is dormant
// and every existing user keeps full access — so shipping billing does not
// retroactively lock current users out. Flip NEXT_PUBLIC_BILLING_ENABLED=true
// once the Zeffy forms are live and you're ready to enforce.
export function isBillingEnabled(): boolean {
  return process.env.NEXT_PUBLIC_BILLING_ENABLED === "true";
}

// The single gate used across the app: can this account use a premium feature?
// Returns true when enforcement is off (dormant) OR the plan includes premium.
export function canUsePremium(plan: string | null | undefined): boolean {
  return !isBillingEnabled() || hasPremium(plan);
}
