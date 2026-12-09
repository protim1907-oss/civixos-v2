-- Billing: add plan columns to profiles for the Lifetime ($39 one-time) citizen
-- upgrade and the Official / Pro subscription tiers.
--
-- plan values:
--   'free'       — default; every account starts here
--   'lifetime'   — citizen one-time $39 (never expires)
--   'official'   — single rep/office subscription (~$49/mo)
--   'pro'        — campaign/org subscription (~$149/mo)
--   'enterprise' — government/enterprise (set manually after a sales deal)
--
-- plan_status mirrors the Stripe subscription status for recurring plans
-- ('active', 'past_due', 'canceled', …); it is null/'active' for lifetime.

alter table public.profiles
  add column if not exists plan                   text not null default 'free',
  add column if not exists plan_status            text,
  add column if not exists stripe_customer_id     text,
  add column if not exists stripe_subscription_id text,
  add column if not exists plan_updated_at        timestamptz;

-- Fast lookup from a Stripe webhook back to the owning profile.
create index if not exists profiles_stripe_customer_idx
  on public.profiles (stripe_customer_id)
  where stripe_customer_id is not null;

create index if not exists profiles_stripe_subscription_idx
  on public.profiles (stripe_subscription_id)
  where stripe_subscription_id is not null;

-- Guard against unexpected values.
alter table public.profiles
  drop constraint if exists profiles_plan_check;
alter table public.profiles
  add constraint profiles_plan_check
  check (plan in ('free', 'lifetime', 'official', 'pro', 'enterprise'));

-- Note: the plan is written only by the Stripe webhook using the service-role
-- key (which bypasses RLS). No citizen-facing RLS policy change is needed —
-- existing "users can read their own profile" policies already expose plan to
-- the owner for feature-gating.
