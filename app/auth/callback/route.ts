import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/dashboard";

  const supabase = await createClient();

  if (code) {
    // No hardcoded email→district mappings. New users choose their district at
    // signup (previously protim1907@gmail.com was pinned to TX-35).
    await supabase.auth.exchangeCodeForSession(code);
  }

  const {
    data: { user: finalUser },
  } = await supabase.auth.getUser();

  // First-time OAuth sign-up: Supabase stamps created_at at first sign-in, so a
  // very recent created_at means this callback just registered a new account.
  // Flag the redirect so the client can fire the X "SignUp" conversion event
  // (the pixel is client-side and can't run in this server route).
  const isNewSignup =
    !!finalUser?.created_at &&
    Date.now() - new Date(finalUser.created_at).getTime() < 5 * 60 * 1000;
  const flag = (url: string) =>
    isNewSignup ? `${url}${url.includes("?") ? "&" : "?"}x_signup=1` : url;

  if (finalUser && !searchParams.get("next")) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, district")
      .eq("id", finalUser.id)
      .maybeSingle();

    const role = profile?.role;
    if (role === "admin") return NextResponse.redirect(flag(`${origin}/admin`));
    if (role === "moderator") return NextResponse.redirect(flag(`${origin}/moderator`));
    if (role === "official") return NextResponse.redirect(flag(`${origin}/official-dashboard`));

    // Google/OAuth sign-ups never collect an address, so a citizen can land here
    // with no district. Gate them through district completion before the app —
    // this both makes the feed/surveys/reps work and applies the state service-
    // area check (via /api/resolve-district). Privileged roles are exempt above.
    if (!profile?.district) {
      return NextResponse.redirect(flag(`${origin}/complete-registration`));
    }
  }

  return NextResponse.redirect(flag(`${origin}${next}`));
}