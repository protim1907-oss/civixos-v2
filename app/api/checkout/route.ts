import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getStripe } from "@/lib/stripe";
import {
  isCheckoutablePlan,
  PLAN_CHECKOUT_MODE,
  PLAN_PRICE_ENV,
} from "@/lib/billing/plans";

// Creates a Stripe Checkout Session for the signed-in user and returns its URL.
// Body: { plan: "lifetime" | "official" | "pro" }
export async function POST(request: Request) {
  let plan = "";
  try {
    const body = await request.json();
    plan = String(body?.plan || "");
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!isCheckoutablePlan(plan)) {
    return NextResponse.json({ error: "Unknown plan." }, { status: 400 });
  }

  // Must be signed in — we tie the purchase to the user's account.
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Please sign in to continue.", code: "unauthenticated" }, { status: 401 });
  }

  const stripe = getStripe();
  const priceId = process.env[PLAN_PRICE_ENV[plan]];

  if (!stripe || !priceId) {
    // Checkout not configured yet — let the UI show a friendly message.
    return NextResponse.json(
      { error: "Checkout is being finalized. Please try again soon.", code: "not_configured" },
      { status: 503 }
    );
  }

  const origin =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    new URL(request.url).origin;

  // Reuse an existing Stripe customer for this profile if we have one.
  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .maybeSingle();

  const mode = PLAN_CHECKOUT_MODE[plan];

  try {
    const session = await stripe.checkout.sessions.create({
      mode,
      line_items: [{ price: priceId, quantity: 1 }],
      // Ties the Stripe payment back to this exact account in the webhook.
      client_reference_id: user.id,
      metadata: { user_id: user.id, plan },
      ...(mode === "subscription"
        ? { subscription_data: { metadata: { user_id: user.id, plan } } }
        : { payment_intent_data: { metadata: { user_id: user.id, plan } } }),
      ...(profile?.stripe_customer_id
        ? { customer: profile.stripe_customer_id }
        : { customer_email: user.email ?? undefined }),
      allow_promotion_codes: true,
      success_url: `${origin}/billing?success=1`,
      cancel_url: `${origin}/billing?canceled=1`,
    });

    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Checkout session error:", err);
    return NextResponse.json({ error: "Could not start checkout. Please try again." }, { status: 500 });
  }
}
