import { NextResponse } from "next/server";
import { createSupabaseUserClient } from "@/lib/supabase/user";

// An OAuth provider (if one is ever added) redirects here after the user
// authenticates on its own site — Supabase sends a `code` param, exchanged
// here for a session cookie via PKCE.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createSupabaseUserClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login`);
}
