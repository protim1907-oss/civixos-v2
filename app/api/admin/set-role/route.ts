import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Change a user's role from the mobile admin console. Service-role (so it works
// regardless of per-client RLS), but gated: the caller must be an admin.
export const runtime = "nodejs";

const ROLES = new Set(["citizen", "moderator", "official", "admin"]);

export async function POST(req: NextRequest) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return NextResponse.json({ error: "Not authenticated." }, { status: 401 });

  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
  if (userErr || !userData?.user) {
    return NextResponse.json({ error: "Invalid or expired session." }, { status: 401 });
  }

  const { data: me } = await supabaseAdmin
    .from("profiles")
    .select("role")
    .eq("id", userData.user.id)
    .maybeSingle();
  if (((me?.role as string) || "citizen") !== "admin") {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = await req.json().catch(() => ({} as any));
  const userId = String(body?.userId || "").trim();
  const role = String(body?.role || "").trim();
  if (!userId || !ROLES.has(role)) {
    return NextResponse.json({ error: "A valid userId and role are required." }, { status: 400 });
  }

  const { error } = await supabaseAdmin.from("profiles").update({ role }).eq("id", userId);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
