import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import {
  tierForAmount,
  isActiveSince,
  MEMBERSHIP,
  type MembershipStatus,
} from "@/lib/membership";

// Returns the authenticated user's current recurring-membership status,
// computed from their *recurring* contributions in platform_donations (matched
// by email). Runs the read with the service role and only ever for the caller's
// own email — donation records are otherwise admin-only. Mirrors the security
// model of /api/my-donor-tier.
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const { data, error } = await supabaseAdmin
    .from("platform_donations")
    .select("amount, created_at, recurring")
    .ilike("donor_email", user.email)
    .eq("recurring", true)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("my-membership error:", error.message);
    return NextResponse.json({ error: "Unable to load membership." }, { status: 500 });
  }

  const rows = data ?? [];

  const empty: MembershipStatus = {
    member: false,
    tier: null,
    tierName: null,
    monthly: null,
    active: false,
    lastChargeAt: null,
    since: null,
    nextChargeAround: null,
  };

  if (rows.length === 0) {
    return NextResponse.json(empty);
  }

  // Most recent recurring charge drives the current tier (members can change
  // their amount over time).
  const latest = rows[0];
  const lastChargeAt = latest.created_at ?? null;
  const tier = tierForAmount(Number(latest.amount) || 0);
  const active = isActiveSince(lastChargeAt);

  // Earliest recurring charge = member since.
  const since = rows[rows.length - 1]?.created_at ?? lastChargeAt;

  // Approximate next charge: one month after the last one.
  let nextChargeAround: string | null = null;
  if (lastChargeAt) {
    const d = new Date(lastChargeAt);
    d.setMonth(d.getMonth() + 1);
    nextChargeAround = d.toISOString();
  }

  const status: MembershipStatus = {
    member: active && tier !== null,
    tier,
    tierName: tier ? MEMBERSHIP[tier].name : null,
    monthly: tier ? MEMBERSHIP[tier].monthly : Number(latest.amount) || null,
    active,
    lastChargeAt,
    since,
    nextChargeAround,
  };

  return NextResponse.json(status);
}
