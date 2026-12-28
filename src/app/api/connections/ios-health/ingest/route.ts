import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient, hasSupabaseConfig } from "@/lib/supabase/server";
import { METRIC_TYPES } from "@/lib/bodyMetrics/types";

const metricSchema = z.object({
  metric_type: z.enum(METRIC_TYPES),
  value: z.number().finite(),
  recorded_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const bodySchema = z.object({
  metrics: z.array(metricSchema).min(1).max(500),
});

// Called by the companion iOS app's background sync, not from the browser —
// same pattern as android-health/ingest. Authenticated by a real Supabase
// session (the app signs in with the same Google account as the website),
// so there's no separate per-app token to generate or paste anywhere, and no
// Shortcut to build by hand: the app reads HealthKit directly.
export async function POST(request: Request) {
  if (!hasSupabaseConfig()) {
    return NextResponse.json({ error: "Supabase non configurato" }, { status: 503 });
  }

  const auth = request.headers.get("authorization") ?? "";
  const accessToken = auth.startsWith("Bearer ") ? auth.slice("Bearer ".length) : null;
  if (!accessToken) return NextResponse.json({ error: "Token mancante" }, { status: 401 });

  const admin = createSupabaseServerClient();
  const {
    data: { user },
  } = await admin.auth.getUser(accessToken);
  if (!user) return NextResponse.json({ error: "Sessione non valida — accedi di nuovo nell'app." }, { status: 401 });

  const json = await request.json();
  const parsed = bodySchema.safeParse(json.metrics ? json : { metrics: [json] });
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dati non validi" }, { status: 400 });
  }

  const rows = parsed.data.metrics.map((m) => ({
    user_id: user.id,
    metric_type: m.metric_type,
    value: m.value,
    recorded_at: m.recorded_at,
    source: "ios_health" as const,
  }));

  const { error } = await admin
    .from("body_metrics")
    .upsert(rows, { onConflict: "user_id,metric_type,recorded_at,source" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await admin.from("connected_accounts").upsert(
    {
      user_id: user.id,
      provider: "ios_health",
      status: "connected",
      last_synced_at: new Date().toISOString(),
      last_error: null,
    },
    { onConflict: "user_id,provider" }
  );

  return NextResponse.json({ ok: true, inserted: rows.length });
}
