import { NextResponse } from "next/server";
import { createSupabaseUserClient } from "@/lib/supabase/user";

// Strava OAuth, authorization-code flow. Free, self-serve, up to 10 athletes
// without review (Strava's June 2026 developer-program update) — plenty for
// a solo athlete or a small roster. Needs a Strava API app registered at
// strava.com/settings/api (STRAVA_CLIENT_ID/SECRET in .env.local).
export async function GET() {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"));

  const clientId = process.env.STRAVA_CLIENT_ID;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!clientId || !siteUrl) {
    return NextResponse.redirect(new URL("/connections?error=strava_not_configured", siteUrl ?? "http://localhost:3000"));
  }

  const redirectUri = `${siteUrl}/api/connections/strava/callback`;
  const authorizeUrl = new URL("https://www.strava.com/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", clientId);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("approval_prompt", "auto");
  authorizeUrl.searchParams.set("scope", "read,activity:read_all,profile:read_all");

  return NextResponse.redirect(authorizeUrl.toString());
}
