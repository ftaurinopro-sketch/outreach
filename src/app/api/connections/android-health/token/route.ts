import { NextResponse } from "next/server";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { generateIngestToken } from "@/lib/connections/ingestToken";

// Mirrors apple-health/token — same per-user bearer-token pattern, fed to the
// companion Android app's settings screen instead of an Apple Shortcut.
// Regenerating always invalidates the previous token (upsert overwrites the
// stored hash) — the app needs to be given the new one.
export async function POST() {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const { token, hash } = generateIngestToken();

  const { error } = await supabase.from("connected_accounts").upsert(
    {
      user_id: user.id,
      provider: "android_health",
      status: "connected",
      external_account_id: hash,
      last_error: null,
    },
    { onConflict: "user_id,provider" }
  );

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ token });
}
