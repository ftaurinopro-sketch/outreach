import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { encryptSecret } from "@/lib/crypto";
import { PROVIDERS } from "@/lib/connections/types";

// For the one remaining API-key style provider (Garmin personal key — read
// only, see garmin.ts). Strava and Hevy go through their own OAuth routes
// (/api/connections/{strava,hevy}/*); Apple Health goes through
// /api/connections/apple-health/ingest.
const bodySchema = z.object({
  provider: z.literal("garmin"),
  api_key: z.string().min(1, "Chiave API mancante"),
});

export async function POST(request: Request) {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const json = await request.json();
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dati non validi" }, { status: 400 });
  }

  let encrypted: string;
  try {
    encrypted = encryptSecret(JSON.stringify({ api_key: parsed.data.api_key }));
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Errore di cifratura" }, { status: 500 });
  }

  const { error } = await supabase.from("connected_accounts").upsert(
    {
      user_id: user.id,
      provider: parsed.data.provider,
      status: "connected",
      encrypted_credentials: encrypted,
      last_error: null,
    },
    { onConflict: "user_id,provider" }
  );

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const provider = searchParams.get("provider");
  if (!provider || !PROVIDERS.includes(provider as never)) {
    return NextResponse.json({ error: "Provider non valido" }, { status: 400 });
  }

  const { error } = await supabase
    .from("connected_accounts")
    .delete()
    .eq("user_id", user.id)
    .eq("provider", provider);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
