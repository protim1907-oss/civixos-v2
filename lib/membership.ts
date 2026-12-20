// Recurring membership model for Civix250, derived from Zeffy recurring
// contributions that the hourly /api/zeffy-sync writes into platform_donations
// (amount + recurring flag). No separate billing table: a member's current tier
// is whatever their most recent *recurring* contribution amount maps to, as
// long as that charge is recent enough to still count as active.

export type MembershipTier = "supporting" | "sustaining";

export const MEMBERSHIP: Record<
  MembershipTier,
  { name: string; monthly: number; rank: number }
> = {
  supporting: { name: "Supporting Member", monthly: 5, rank: 1 },
  sustaining: { name: "Sustaining Member", monthly: 15, rank: 2 },
};

// A recurring charge counts as an active membership until this many days after
// the last charge (a monthly cycle + a grace window for Zeffy sync lag / retries).
export const MEMBERSHIP_ACTIVE_DAYS = 40;

// Map a recurring monthly contribution amount (USD) to a membership tier.
// $15+ → Sustaining, $5–$14.99 → Supporting, under $5 → no tier (still a
// valued recurring supporter, just not a named membership tier).
export function tierForAmount(amount: number): MembershipTier | null {
  if (!Number.isFinite(amount)) return null;
  if (amount >= MEMBERSHIP.sustaining.monthly) return "sustaining";
  if (amount >= MEMBERSHIP.supporting.monthly) return "supporting";
  return null;
}

export function isActiveSince(lastChargeISO: string | null | undefined): boolean {
  if (!lastChargeISO) return false;
  const last = new Date(lastChargeISO).getTime();
  if (!Number.isFinite(last)) return false;
  const ageDays = (Date.now() - last) / 86_400_000;
  return ageDays <= MEMBERSHIP_ACTIVE_DAYS;
}

export type MembershipStatus = {
  member: boolean;
  tier: MembershipTier | null;
  tierName: string | null;
  monthly: number | null;
  active: boolean;
  lastChargeAt: string | null;
  since: string | null;
  nextChargeAround: string | null;
};
