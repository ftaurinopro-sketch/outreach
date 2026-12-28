import { NextResponse } from "next/server";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { encryptSecret } from "@/lib/crypto";

type HevyTokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user_id: string;
};

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const error = searchParams.get("error");
  const state = searchParams.get("state");
  const expectedState = request.headers
    .get("cookie")
    ?.split("; ")
    .find((c) => c.startsWith("hevy_oauth_state="))
    ?.slice("hevy_oauth_state=".length);

  if (error || !code) {
    return NextResponse.redirect(`${origin}/connections?error=hevy_denied`);
  }
  if (!state || !expectedState || state !== expectedState) {
    return NextResponse.redirect(`${origin}/connections?error=hevy_state_mismatch`);
  }

  const clientId = process.env.HEVY_CLIENT_ID;
  const clientSecret = process.env.HEVY_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/connections?error=hevy_not_configured`);
  }

  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${origin}/login`);

  const tokenRes = await fetch("https://hevy.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      code,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!tokenRes.ok) {
    return NextResponse.redirect(`${origin}/connections?error=hevy_token_exchange_failed`);
  }

  const token = (await tokenRes.json()) as HevyTokenResponse;
  const encrypted = encryptSecret(
    JSON.stringify({
      access_token: token.access_token,
      refresh_token: token.refresh_token,
      expires_at: Math.floor(Date.now() / 1000) + token.expires_in,
    })
  );

  await supabase.from("connected_accounts").upsert(
    {
      user_id: user.id,
      provider: "hevy",
      status: "connected",
      encrypted_credentials: encrypted,
      external_account_id: token.user_id ?? null,
      last_error: null,
    },
    { onConflict: "user_id,provider" }
  );

  const response = NextResponse.redirect(`${origin}/connections?connected=hevy`);
  response.cookies.set("hevy_oauth_state", "", { maxAge: 0, path: "/api/connections/hevy" });
  return response;
}
