// One-off: Bump GTM outreach to the 20 founders whose emails were found
// (bump-gtm-32-emails.csv). Creates a dedicated campaign, upserts leads,
// inserts approved messages, then sends them spaced out via the normal
// sendCampaignEmail path (suppression check, CAN-SPAM footer, unsubscribe).
// Campaign is left 'running' so cron-followups sends the 3-step Bump sequence.
//   npx tsx --env-file=.env.local scripts/send-bump-gtm32.mts [--dry] [--only=email]
import { createClient } from "@supabase/supabase-js";
import { sendCampaignEmail } from "../lib/outreach/email";

const DRY = process.argv.includes("--dry");
const ONLY = process.argv.find((a) => a.startsWith("--only="))?.slice(7);
const TEST = process.argv.find((a) => a.startsWith("--test="))?.slice(7);
const GAP_MS = 45_000;

const LEADS: [string, string, string][] = [
  ["Luis", "Beyond Media Marketing", "sales@beyondmediamarketing.com"],
  ["Kostiantyn", "League Design", "hello@league.design"],
  ["Steve", "LeadPoint Digital", "sales@leadpointdigital.com"],
  ["Steve", "Clear Digital", "info@cleardigital.com"],
  ["Dalton", "Artisanal Talent", "db@artisanaltalent.com"],
  ["Jill", "Fracktional Solutions", "info@fracktionalsolutions.com"],
  ["Max", "MomentumX Global", "max@momentumx.global"],
  ["Will", "Spencer | Gray", "info@spencergray.com"],
  ["Sridhar", "Huntward Advisors", "info@huntwardadvisors.com"],
  ["Rockelle", "The Flentroy Morris Group", "contact@flentroymorrisgroup.com"],
  ["Zach", "Predictable Profits", "hello@predictableprofits.com"],
  ["Domenic", "Lazio Search Group", "info@laziosearch.com"],
  ["Jordan", "Wayward Medical", "info@waywardmedical.com"],
  ["Lukas", "peaklight", "partnerships@peaklight.news"],
  ["Hudson", "The Hog", "support@thehog.ai"],
  ["Michelle", "Michelle Jones Creative", "hello@michellejonescreative.com"],
  ["Tyler", "Optimist", "tyler@yesoptimist.com"],
  ["Stacy", "MT Talent Solutions", "info@mttalent.ca"],
];
// Full names for the lead records (contact_name).
const FULL: Record<string, string> = {
  "sales@beyondmediamarketing.com": "Luis De La Torre", "hello@league.design": "Kostiantyn Dehtiarov",
  "sales@leadpointdigital.com": "Steve Timofeev", "info@cleardigital.com": "Steve Ohanians",
  "db@artisanaltalent.com": "Dalton Becky", "info@fracktionalsolutions.com": "Jill Frack",
  "max@momentumx.global": "Max Kaufman", "info@spencergray.com": "Will Gowin",
  "info@huntwardadvisors.com": "Sridhar Kuppa", "contact@flentroymorrisgroup.com": "Rockelle Morris",
  "hello@predictableprofits.com": "Zach Burkes", "info@laziosearch.com": "Domenic Maiani",
  "info@waywardmedical.com": "Jordan Tallman", "partnerships@peaklight.news": "Lukas Luft",
  "support@thehog.ai": "Hudson Liao", "hello@michellejonescreative.com": "Michelle Jones",
  "tyler@yesoptimist.com": "Tyler Hakes", "info@mttalent.ca": "Stacy Towers",
};

const subject = (co: string) => `Getting paid faster at ${co}`;
const body = (first: string, co: string) =>
  `Hi ${first},

Quick question: how does ${co} chase late client invoices today? Is it manual follow-ups, or is it handled?

I built Bump to take that off founders' plates. It sends well-timed, polite payment reminders (and follows up on promises to pay) so you get paid faster without the awkward "just checking in" emails. You approve every message and can set quiet hours. It connects to QuickBooks, Xero and Zoho Books.

It's free to try, with no card needed: https://bumppaid.com. Would a 30-second overview be useful?`;

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false },
});

const { data: base } = await sb.from("outreach_campaigns").select("*").eq("name", "Bump — freelancers (US/EU)").single();
if (!base) throw new Error("Base Bump campaign not found");

const NAME = "Bump — GTM founders (US, Dec 2026)";
const campaignFields = {
  name: NAME,
  goal: "Get US agency/consultancy/staffing founders to try Bump.",
  sender_org: "Founder, Bump",
  offering: base.offering,
  ai_prompt: base.ai_prompt,
  footer_reason: "You received this because you run a services business that invoices clients. If it isn't relevant,",
  from_name: "Protim Ghosh",
  from_email: "protim@bumppaid.com",
  reply_to: "protim@bumppaid.com",
  postal_address: base.postal_address,
  daily_cap: 25,
  audience_filter: { tags: ["bump-gtm32"] },
  status: DRY || TEST ? "paused" : "running",
};
let { data: campaign } = await sb.from("outreach_campaigns").select("*").eq("name", NAME).maybeSingle();
if (!campaign) {
  const r = await sb.from("outreach_campaigns").insert(campaignFields).select().single();
  if (r.error) throw r.error;
  campaign = r.data;
} else {
  const upd = { from_name: campaignFields.from_name, from_email: campaignFields.from_email, reply_to: campaignFields.reply_to,
    ...(DRY || TEST ? {} : { status: "running" }) };
  const r = await sb.from("outreach_campaigns").update(upd).eq("id", campaign.id).select().single();
  if (r.error) throw r.error;
  campaign = r.data;
}
console.log(`Campaign ${campaign.id} (${NAME}) from ${campaign.from_email} status=${campaign.status}`);

// --test=addr: send one sample (Luis / Beyond Media copy) to addr, no DB writes.
if (TEST) {
  const res = await sendCampaignEmail({ campaign, to: TEST, subject: "[TEST] " + subject("Beyond Media Marketing"), bodyText: body("Luis", "Beyond Media Marketing") });
  console.log(res.ok ? `test sent to ${TEST} (${res.providerId})` : `test FAILED: ${res.error}`);
  process.exit(res.ok ? 0 : 1);
}

const list = LEADS.filter(([, , e]) => !ONLY || e === ONLY);
let sent = 0, failed = 0, skipped = 0;
for (let i = 0; i < list.length; i++) {
  const [first, co, email] = list[i];
  // Lead upsert (dedupe on email).
  let { data: lead } = await sb.from("outreach_leads").select("*").ilike("email", email).maybeSingle();
  if (!lead) {
    const r = await sb.from("outreach_leads").insert({
      email, org_name: co, contact_name: FULL[email], region: "us", country: "United States",
      source: "gtm-32", status: "new", tags: ["bump", "bump-gtm32"],
    }).select().single();
    if (r.error) { console.error(`LEAD FAIL ${email}: ${r.error.message}`); failed++; continue; }
    lead = r.data;
  }
  let { data: msg } = await sb.from("outreach_messages").select("*")
    .eq("campaign_id", campaign.id).eq("lead_id", lead.id).maybeSingle();
  if (msg?.status === "sent") { console.log(`already sent ${email}`); skipped++; continue; }
  if (!msg) {
    const r = await sb.from("outreach_messages").insert({
      campaign_id: campaign.id, lead_id: lead.id, to_email: email,
      subject: subject(co), body: body(first, co), status: "approved", approved_at: new Date().toISOString(),
    }).select().single();
    if (r.error) { console.error(`MSG FAIL ${email}: ${r.error.message}`); failed++; continue; }
    msg = r.data;
  }
  if (DRY) { console.log(`[dry] ${email} — ${msg.subject}`); continue; }

  await sb.from("outreach_messages").update({ status: "sending", approved_at: msg.approved_at ?? new Date().toISOString() }).eq("id", msg.id);
  const res = await sendCampaignEmail({ campaign, to: email, subject: msg.subject, bodyText: msg.body });
  if (res.ok) {
    await sb.from("outreach_messages").update({ status: "sent", provider_id: res.providerId, sent_at: new Date().toISOString(), error: null }).eq("id", msg.id);
    await sb.from("outreach_leads").update({ status: "contacted" }).eq("id", lead.id);
    console.log(`✓ ${new Date().toISOString()} ${email}`); sent++;
  } else if (res.suppressed) {
    await sb.from("outreach_messages").update({ status: "skipped", error: res.error }).eq("id", msg.id);
    console.log(`– suppressed ${email}`); skipped++;
  } else {
    await sb.from("outreach_messages").update({ status: "failed", error: res.error }).eq("id", msg.id);
    console.error(`✗ ${email}: ${res.error}`); failed++;
  }
  if (i < list.length - 1) await new Promise((r) => setTimeout(r, GAP_MS));
}
console.log(`\nDone: sent=${sent} failed=${failed} skipped=${skipped}`);
