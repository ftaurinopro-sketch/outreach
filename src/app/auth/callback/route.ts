import { NextResponse } from "next/server";
import { createSupabaseUserClient } from "@/lib/supabase/user";

// Google redirects here after the user authenticates on Google's own site —
// Supabase sends a `code` param, exchanged here for a session cookie via
// PKCE. This is also the single login entry point now that auth is
// Google-only, so it's where we record the access-log row for the
// superadmin "Log accessi" page.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = await createSupabaseUserClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        await supabase.from("access_log").insert({
          user_id: user.id,
          user_agent: request.headers.get("user-agent"),
          ip: request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null,
        });
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login`);
}
