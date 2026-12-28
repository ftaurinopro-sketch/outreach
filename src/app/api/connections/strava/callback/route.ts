import { NextResponse } from "next/server";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { encryptSecret } from "@/lib/crypto";

type StravaTokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete?: { id: number };
};

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");

  if (error || !code) {
    return NextResponse.redirect(`${origin}/connections?error=strava_denied`);
  }

  const clientId = process.env.STRAVA_CLIENT_ID;
  const clientSecret = process.env.STRAVA_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/connections?error=strava_not_configured`);
  }

  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${origin}/login`);

  const tokenRes = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      code,
      grant_type: "authorization_code",
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(`${origin}/connections?error=strava_token_exchange_failed`);
  }

  const token = (await tokenRes.json()) as StravaTokenResponse;
  const encrypted = encryptSecret(
    JSON.stringify({
      access_token: token.access_token,
      refresh_token: token.refresh_token,
      expires_at: token.expires_at,
    })
  );

  await supabase.from("connected_accounts").upsert(
    {
      user_id: user.id,
      provider: "strava",
      status: "connected",
      encrypted_credentials: encrypted,
      external_account_id: token.athlete?.id ? String(token.athlete.id) : null,
      last_error: null,
    },
    { onConflict: "user_id,provider" }
  );

  return NextResponse.redirect(`${origin}/connections?connected=strava`);
}
