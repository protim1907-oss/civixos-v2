// Populate district_representatives.x_handle from the authoritative
// unitedstates/congress-legislators social-media dataset.
//
// Run the column migration first (sql/add-x-handle-representatives.sql), then:
//   SUPABASE_SERVICE_ROLE_KEY=... NEXT_PUBLIC_SUPABASE_URL=... node scripts/seed-x-handles.mjs
// or pass an env file path:
//   node scripts/seed-x-handles.mjs .env.local
//
// Matching is deterministic: House members are matched by state + district
// number (parsed from district_code), so handles cannot land on the wrong rep.
// The D.C. delegate (stored as DC-98) is mapped to the dataset's DC-0 entry.

import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";

// Allow an optional env-file argument (e.g. .env.local) for local runs.
const envArg = process.argv[2];
if (envArg && fs.existsSync(envArg)) {
  for (const line of fs.readFileSync(envArg, "utf8").split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!supabaseUrl || !serviceRoleKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const UA = { "User-Agent": "civix250-seed/1.0 (contact: admin@civix250.com)" };
const getJSON = async (u) => {
  const r = await fetch(u, { headers: UA });
  if (!r.ok) throw new Error(`${u} -> ${r.status}`);
  return r.json();
};

async function main() {
  const [current, social] = await Promise.all([
    getJSON("https://unitedstates.github.io/congress-legislators/legislators-current.json"),
    getJSON("https://unitedstates.github.io/congress-legislators/legislators-social-media.json"),
  ]);

  // bioguide -> X/Twitter screen name
  const handleByBioguide = new Map();
  for (const s of social) {
    const b = s?.id?.bioguide;
    const h = s?.social?.twitter;
    if (b && h) handleByBioguide.set(b, String(h).replace(/^@/, "").trim());
  }

  // "ST-<num>" -> handle, for sitting House members (incl. at-large = 0).
  const handleByDistrict = new Map();
  for (const p of current) {
    const t = p.terms.at(-1);
    if (t.type !== "rep") continue;
    const handle = handleByBioguide.get(p.id.bioguide);
    if (!handle) continue;
    const key = `${t.state}-${Number(t.district)}`;
    handleByDistrict.set(key, handle);
  }

  const { data: rows, error } = await supabase
    .from("district_representatives")
    .select("id, district_code, name, is_active")
    .eq("is_active", true);
  if (error) throw error;

  let updated = 0;
  let unchanged = 0;
  const skipped = [];

  for (const r of rows) {
    const m = String(r.district_code || "").match(/^([A-Z]{2})-0*(\d+)$/);
    if (!m) {
      skipped.push(`${r.district_code} ${r.name}`);
      continue;
    }
    // The D.C. delegate is stored as DC-98; the dataset keys it as DC-0.
    const key = m[1] === "DC" ? "DC-0" : `${m[1]}-${Number(m[2])}`;
    const handle = handleByDistrict.get(key);
    if (!handle) {
      skipped.push(`${r.district_code} ${r.name}`);
      continue;
    }

    const { error: upErr } = await supabase
      .from("district_representatives")
      .update({ x_handle: handle })
      .eq("id", r.id);
    if (upErr) {
      console.error(`Update failed for ${r.district_code} ${r.name}:`, upErr.message);
      continue;
    }
    updated += 1;
  }

  console.log(`Done. updated=${updated} unchanged=${unchanged} skipped(noHandle/vacant)=${skipped.length}`);
  if (skipped.length) console.log("Skipped:", skipped.join(" | "));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
