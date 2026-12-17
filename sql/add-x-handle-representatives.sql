-- Adds an X (Twitter) handle column to the representatives directory.
-- Handle is stored as the bare screen name (no leading "@"), e.g. "RepChipRoy".
-- Populated from the authoritative unitedstates/congress-legislators
-- "legislators-social-media" dataset via scripts/seed-x-handles.mjs.

alter table public.district_representatives
  add column if not exists x_handle text;
