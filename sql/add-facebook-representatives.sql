-- Adds a Facebook page column to the representatives directory.
-- Stored as the bare page username/slug (no URL), e.g. "RepSteveWomack",
-- linked as https://facebook.com/<facebook>. Populated from the authoritative
-- unitedstates/congress-legislators social-media dataset via
-- scripts/seed-fb-pages.mjs.

alter table public.district_representatives
  add column if not exists facebook text;
