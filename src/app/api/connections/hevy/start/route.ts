import { NextResponse } from "next/server";
import { createSupabaseUserClient } from "@/lib/supabase/user";

// Hevy OAuth, authorization-code flow (developers.hevy.com/authentication).
// Needs a Hevy OAuth app registered at developers.hevy.com/apps
// (HEVY_CLIENT_ID/SECRET in .env.local), with this route's callback URL
// added as one of the app's redirect URIs.
export async function GET() {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(new URL("/login", process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"));

  const clientId = process.env.HEVY_CLIENT_ID;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!clientId || !siteUrl) {
    return NextResponse.redirect(new URL("/connections?error=hevy_not_configured", siteUrl ?? "http://localhost:3000"));
  }

  const redirectUri = `${siteUrl}/api/connections/hevy/callback`;
  const state = crypto.randomUUID();
  const authorizeUrl = new URL("https://hevy.com/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", clientId);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set("state", state);
  // Without this, Hevy grants only its default scope (enough to create
  // routines, confirmed working) but not reading logged workouts — a live
  // call to GET /v1/workouts came back "Forbidden access to scope
  // 'read-workout'" until this was added.
  authorizeUrl.searchParams.set("scope", "read-workout");

  const response = NextResponse.redirect(authorizeUrl.toString());
  response.cookies.set("hevy_oauth_state", state, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 600,
    path: "/api/connections/hevy",
  });
  return response;
}
