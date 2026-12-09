// Central billing/plan definitions shared by the billing page, the checkout
// API, the Stripe webhook, and feature-gating.

export type PlanId = "free" | "lifetime" | "official" | "pro" | "enterprise";

// Plans a user can self-purchase through Stripe Checkout. "enterprise" is sold
// manually (contact sales) and "free" needs no checkout, so neither is here.
export const CHECKOUTABLE_PLANS = ["lifetime", "official", "pro"] as const;
export type CheckoutablePlan = (typeof CHECKOUTABLE_PLANS)[number];

export function isCheckoutablePlan(value: string): value is CheckoutablePlan {
  return (CHECKOUTABLE_PLANS as readonly string[]).includes(value);
}

// Stripe Checkout mode per plan: the citizen Lifetime pass is a one-time
// payment; the official/org tiers are recurring subscriptions.
export const PLAN_CHECKOUT_MODE: Record<CheckoutablePlan, "payment" | "subscription"> = {
  lifetime: "payment",
  official: "subscription",
  pro: "subscription",
};

// Env var holding the Stripe Price ID for each checkoutable plan.
export const PLAN_PRICE_ENV: Record<CheckoutablePlan, string> = {
  lifetime: "STRIPE_PRICE_LIFETIME",
  official: "STRIPE_PRICE_OFFICIAL",
  pro: "STRIPE_PRICE_PRO",
};

// Does a plan grant premium citizen features (direct rep chat, unlimited
// surveys, priority alerts)? Lifetime and every paid org tier do.
export function hasPremium(plan: string | null | undefined): boolean {
  return plan === "lifetime" || plan === "official" || plan === "pro" || plan === "enterprise";
}

// Master switch for enforcement. While false (default), the paywall is dormant
// and every existing citizen keeps full access — so shipping billing does not
// retroactively lock current users out. Flip NEXT_PUBLIC_BILLING_ENABLED=true
// once Stripe is live and you're ready to enforce.
export function isBillingEnabled(): boolean {
  return process.env.NEXT_PUBLIC_BILLING_ENABLED === "true";
}

// The single gate used across the app: can this account use a premium feature?
// Returns true when enforcement is off (dormant) OR the plan includes premium.
export function canUsePremium(plan: string | null | undefined): boolean {
  return !isBillingEnabled() || hasPremium(plan);
}
