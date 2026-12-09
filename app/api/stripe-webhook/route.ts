import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Stripe must receive the raw request body to verify the signature.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const stripe = getStripe();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripe || !webhookSecret) {
    return NextResponse.json({ error: "Webhook not configured." }, { status: 503 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing signature." }, { status: 400 });
  }

  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    console.error("Stripe signature verification failed:", err);
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.client_reference_id || session.metadata?.user_id;
        const plan = session.metadata?.plan;

        if (userId && plan) {
          await supabaseAdmin
            .from("profiles")
            .update({
              plan,
              plan_status: "active",
              stripe_customer_id:
                typeof session.customer === "string" ? session.customer : null,
              stripe_subscription_id:
                typeof session.subscription === "string" ? session.subscription : null,
              plan_updated_at: new Date().toISOString(),
            })
            .eq("id", userId);
        }
        break;
      }

      case "customer.subscription.updated": {
        const sub = event.data.object as Stripe.Subscription;
        const plan = sub.metadata?.plan;
        // active/trialing → keep the plan; past_due keeps access but flags it;
        // canceled/unpaid → downgrade to free.
        const downgrade = sub.status === "canceled" || sub.status === "unpaid";
        await updateBySubscription(sub, {
          plan: downgrade ? "free" : plan,
          plan_status: sub.status,
        });
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        await updateBySubscription(sub, { plan: "free", plan_status: "canceled" });
        break;
      }

      default:
        // Ignore other event types.
        break;
    }
  } catch (err) {
    console.error(`Error handling Stripe event ${event.type}:`, err);
    return NextResponse.json({ error: "Handler error." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}

// Map a subscription event back to its profile (by subscription id, then
// customer id) and apply the update. Never touches lifetime accounts.
async function updateBySubscription(
  sub: Stripe.Subscription,
  patch: { plan?: string; plan_status: string }
) {
  const update: Record<string, unknown> = {
    plan_status: patch.plan_status,
    plan_updated_at: new Date().toISOString(),
  };
  if (patch.plan) update.plan = patch.plan;

  // Prefer the stored subscription id; fall back to the customer id.
  const bySub = await supabaseAdmin
    .from("profiles")
    .update(update)
    .eq("stripe_subscription_id", sub.id)
    .neq("plan", "lifetime")
    .select("id");

  if (!bySub.error && bySub.data && bySub.data.length > 0) return;

  const customerId = typeof sub.customer === "string" ? sub.customer : null;
  if (customerId) {
    await supabaseAdmin
      .from("profiles")
      .update(update)
      .eq("stripe_customer_id", customerId)
      .neq("plan", "lifetime");
  }
}
