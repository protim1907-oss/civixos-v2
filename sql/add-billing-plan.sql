-- Billing: add plan columns to profiles for the Lifetime ($39 one-time) citizen
-- upgrade and the Official / Pro subscription tiers.
--
-- Payments are collected through Zeffy hosted forms. The plan is granted
-- server-side by /api/zeffy-sync, which matches a succeeded Zeffy payment's
-- buyer email + form to a profile (no card data or customer IDs are stored here).
--
-- plan values:
--   'free'       — default; every account starts here
--   'lifetime'   — citizen one-time $39 (never expires)
--   'official'   — single rep/office membership (~$49/mo)
--   'pro'        — campaign/org membership (~$149/mo)
--   'enterprise' — government/enterprise (set manually after a sales deal)

alter table public.profiles
  add column if not exists plan            text not null default 'free',
  add column if not exists plan_status     text,
  add column if not exists plan_updated_at timestamptz;

-- Guard against unexpected values.
alter table public.profiles
  drop constraint if exists profiles_plan_check;
alter table public.profiles
  add constraint profiles_plan_check
  check (plan in ('free', 'lifetime', 'official', 'pro', 'enterprise'));

-- Note: plan is written only by the Zeffy sync using the service-role key (which
-- bypasses RLS). No citizen-facing RLS change is needed — existing "users can
-- read their own profile" policies already expose plan to the owner for gating.
