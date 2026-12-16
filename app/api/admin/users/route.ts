import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

// Admin user directory for the mobile app. Runs with the service role
// (RLS-independent) but is gated to admins: the caller's Supabase access token
// is verified and their profile role must be "admin". This mirrors how
// /api/citizens exposes directory data the client can't read directly, and
// avoids depending on per-client RLS behavior for the admin console.
export const runtime = "nodejs";

async function requireAdmin(req: NextRequest) {
  const token = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!token) return { error: "Not authenticated.", status: 401 as const };

  const { data: userData, error: userErr } = await supabaseAdmin.auth.getUser(token);
  if (userErr || !userData?.user) {
    return { error: "Invalid or expired session.", status: 401 as const };
  }
  const { data: me } = await supabaseAdmin
    .from("profiles")
    .select("id, full_name, email, role")
    .eq("id", userData.user.id)
    .maybeSingle();

  const callerRole = (me?.role as string) || "citizen";
  const callerEmail = (me?.email as string) || userData.user.email || "";
  if (callerRole !== "admin") {
    return {
      error: "Admin access required.",
      status: 403 as const,
      callerRole,
      callerEmail,
    };
  }
  return { ok: true as const, callerRole, callerEmail, callerId: userData.user.id };
}

export async function GET(req: NextRequest) {
  const auth = await requireAdmin(req);
  if (!("ok" in auth)) {
    return NextResponse.json(
      { error: auth.error, callerRole: auth.callerRole, callerEmail: auth.callerEmail },
      { status: auth.status }
    );
  }

  const { searchParams } = new URL(req.url);
  const search = (searchParams.get("search") || "").trim();

  let query = supabaseAdmin
    .from("profiles")
    .select("id, full_name, email, role, district")
    .order("full_name", { ascending: true })
    .limit(1000);
  if (search) query = query.or(`full_name.ilike.%${search}%,email.ilike.%${search}%`);

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const users = (data ?? []).map((r) => ({
    id: r.id,
    full_name: r.full_name ?? null,
    email: r.email ?? null,
    role: r.role ?? null,
    district: r.district ?? null,
  }));

  return NextResponse.json({
    users,
    callerEmail: auth.callerEmail,
    callerRole: auth.callerRole,
  });
}
