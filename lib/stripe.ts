import Stripe from "stripe";

// Lazily construct the Stripe client so the app still builds/boots when the key
// isn't configured yet (checkout + webhook routes handle the missing-key case
// gracefully instead of crashing at import time).
let cached: Stripe | null = null;

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  if (!cached) {
    cached = new Stripe(key, { apiVersion: "2025-02-24.acacia" as Stripe.LatestApiVersion });
  }
  return cached;
}
