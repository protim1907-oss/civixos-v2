import crypto from "crypto";
import { Resend } from "resend";
import nodemailer from "nodemailer";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { OutreachCampaign } from "./types";

// ---------------------------------------------------------------------------
// Transport-agnostic sending. Two backends are supported; the active one is
// chosen by OUTREACH_TRANSPORT ("resend" | "smtp"), or auto-detected:
//   - RESEND_API_KEY present            → Resend
//   - SMTP_HOST / SMTP_USER present     → SMTP (nodemailer)
//
// To send from protimghosh@bidsprointernational.com you must either:
//   (a) verify bidsprointernational.com as a domain in Resend, then set
//       RESEND_API_KEY; or
//   (b) set SMTP creds for that mailbox:
//       SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS  (e.g. Google Workspace
//       app password for the bidsprointernational.com account).
// ---------------------------------------------------------------------------
type Transport = "resend" | "smtp" | "none";

function activeTransport(): Transport {
  const forced = process.env.OUTREACH_TRANSPORT?.toLowerCase();
  if (forced === "resend" || forced === "smtp") return forced;
  if (process.env.RESEND_API_KEY) return "resend";
  if (process.env.SMTP_HOST && process.env.SMTP_USER) return "smtp";
  return "none";
}

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

let smtpTransport: nodemailer.Transporter | null = null;
function getSmtp(): nodemailer.Transporter | null {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) return null;
  if (!smtpTransport) {
    const port = Number(process.env.SMTP_PORT) || 587;
    smtpTransport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465, // 465 = implicit TLS; 587 = STARTTLS
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return smtpTransport;
}

// Bump campaigns send from the bumppaid.com Google Workspace mailbox via Gmail
// SMTP (app password in BUMP_SMTP_PASS), independent of the BidSpro Zoho
// transport above. Used whenever a campaign's from_email is @bumppaid.com.
let bumpSmtpTransport: nodemailer.Transporter | null = null;
function isBumpSender(fromEmail: string): boolean {
  return /@bumppaid\.com$/i.test(fromEmail.trim());
}
function getBumpSmtp(fromEmail: string): nodemailer.Transporter | null {
  if (!process.env.BUMP_SMTP_PASS) return null;
  if (!bumpSmtpTransport) {
    bumpSmtpTransport = nodemailer.createTransport({
      host: process.env.BUMP_SMTP_HOST || "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: process.env.BUMP_SMTP_USER || fromEmail,
        pass: process.env.BUMP_SMTP_PASS.replace(/\s+/g, ""),
      },
    });
  }
  return bumpSmtpTransport;
}

const UNSUB_SECRET =
  process.env.OUTREACH_UNSUB_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "dev-secret";

export function getBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://civix250.ai"
  ).replace(/\/$/, "");
}

// Signed token so unsubscribe links can't be forged to suppress arbitrary
// addresses. The token is derived from the recipient's email.
export function unsubToken(email: string): string {
  return crypto
    .createHmac("sha256", UNSUB_SECRET)
    .update(email.trim().toLowerCase())
    .digest("hex")
    .slice(0, 32);
}

export function verifyUnsubToken(email: string, token: string): boolean {
  const expected = unsubToken(email);
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(token));
  } catch {
    return false;
  }
}

export function unsubscribeUrl(email: string): string {
  const params = new URLSearchParams({ e: email, t: unsubToken(email) });
  return `${getBaseUrl()}/api/outreach/unsubscribe?${params.toString()}`;
}

// Global opt-out / bounce check. Runs before every send.
export async function isSuppressed(email: string): Promise<boolean> {
  const { data } = await supabaseAdmin
    .from("outreach_suppressions")
    .select("id")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();
  return Boolean(data);
}

export async function addSuppression(
  email: string,
  reason: "unsubscribed" | "bounced" | "complained" | "manual"
): Promise<void> {
  await supabaseAdmin
    .from("outreach_suppressions")
    .upsert(
      { email: email.trim().toLowerCase(), reason },
      { onConflict: "email" }
    );
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// Turn bare URLs (https://... or www....) in already-escaped text into clickable
// links. Safe to run after escapeHtml because URLs contain no &/</> to escape.
function linkify(escaped: string): string {
  return escaped.replace(
    /\b((?:https?:\/\/|www\.)[^\s<]+[^\s<.,;:!?)])/gi,
    (url) => {
      const href = url.startsWith("http") ? url : `https://${url}`;
      return `<a href="${href}" style="color:#2563eb;">${url}</a>`;
    }
  );
}

function buildHtml(
  bodyText: string,
  campaign: OutreachCampaign,
  unsubUrl: string
): string {
  const paragraphs = bodyText
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px;">${linkify(escapeHtml(p)).replace(/\n/g, "<br/>")}</p>`)
    .join("");

  // Signature: name, plus the org line if the campaign has one.
  const signature = campaign.sender_org
    ? `— ${escapeHtml(campaign.from_name)}<br/>${escapeHtml(campaign.sender_org)}`
    : `— ${escapeHtml(campaign.from_name)}`;

  // CAN-SPAM: honest sender, physical postal address, working opt-out. The
  // "why you're getting this" line is campaign-driven with a neutral B2B default.
  const reason =
    campaign.footer_reason ||
    "You received this email as a business introduction. If it isn't relevant,";

  return `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;font-size:15px;line-height:1.6;color:#1f2937;max-width:600px;">
  ${paragraphs}
  <p style="margin:18px 0 0;">${signature}</p>
  <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0 12px;"/>
  <p style="font-size:12px;color:#6b7280;margin:0;">
    ${escapeHtml(campaign.postal_address)}<br/>
    ${escapeHtml(reason)}
    <a href="${unsubUrl}" style="color:#6b7280;">unsubscribe</a> to stop receiving these emails.
  </p>
</div>`;
}

export type SendResult =
  | { ok: true; providerId: string | null }
  | { ok: false; error: string; suppressed?: boolean };

export async function sendCampaignEmail(params: {
  campaign: OutreachCampaign;
  to: string;
  subject: string;
  bodyText: string;
  // Threading (for follow-ups): the original message's Message-ID. When set,
  // the email is sent as a reply in the same thread (In-Reply-To / References),
  // so Gmail/Outlook group it with the first email.
  inReplyTo?: string | null;
}): Promise<SendResult> {
  const { campaign, to, subject, bodyText, inReplyTo } = params;

  const bumpSender = isBumpSender(campaign.from_email);
  if (bumpSender && !process.env.BUMP_SMTP_PASS) {
    return {
      ok: false,
      error: "BUMP_SMTP_PASS is not set: bumppaid.com campaigns send via Gmail SMTP.",
    };
  }
  const transport = bumpSender ? "smtp" : activeTransport();
  if (transport === "none") {
    return {
      ok: false,
      error:
        "No email transport configured. Set RESEND_API_KEY (Resend) or SMTP_HOST/SMTP_USER/SMTP_PASS (SMTP).",
    };
  }
  if (await isSuppressed(to)) {
    return { ok: false, error: "Recipient is on the suppression list.", suppressed: true };
  }

  const unsubUrl = unsubscribeUrl(to);
  const html = buildHtml(bodyText, campaign, unsubUrl);
  const from = `${campaign.from_name} <${campaign.from_email}>`;
  const replyTo = campaign.reply_to || campaign.from_email;
  const headers: Record<string, string> = {
    "List-Unsubscribe": `<${unsubUrl}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
  // Reply threading (used by the follow-up cron). Resend takes these as headers;
  // nodemailer has native fields (set below).
  if (inReplyTo) {
    headers["In-Reply-To"] = inReplyTo;
    headers["References"] = inReplyTo;
  }

  try {
    if (transport === "resend") {
      if (!resend) return { ok: false, error: "RESEND_API_KEY is not configured." };
      const { data, error } = await resend.emails.send({
        from,
        to,
        subject,
        html,
        replyTo,
        headers,
      });
      if (error) return { ok: false, error: error.message || "Resend send failed." };
      return { ok: true, providerId: data?.id ?? null };
    }

    // SMTP (nodemailer)
    const smtp = bumpSender ? getBumpSmtp(campaign.from_email) : getSmtp();
    if (!smtp) return { ok: false, error: "SMTP is not configured." };
    const info = await smtp.sendMail({
      from,
      to,
      subject,
      html,
      replyTo,
      headers: {
        "List-Unsubscribe": headers["List-Unsubscribe"],
        "List-Unsubscribe-Post": headers["List-Unsubscribe-Post"],
      },
      ...(inReplyTo ? { inReplyTo, references: inReplyTo } : {}),
    });
    return { ok: true, providerId: info.messageId ?? null };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Unexpected send error.",
    };
  }
}
