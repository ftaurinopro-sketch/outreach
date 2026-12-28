import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient, hasSupabaseConfig } from "@/lib/supabase/server";
import { hashIngestToken } from "@/lib/connections/ingestToken";
import { METRIC_TYPES } from "@/lib/bodyMetrics/types";

const metricSchema = z.object({
  metric_type: z.enum(METRIC_TYPES),
  value: z.number().finite(),
  recorded_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const bodySchema = z.object({
  metrics: z.array(metricSchema).min(1).max(500),
});

// Called by the athlete's own Apple Shortcut (see /connections instructions),
// not from the browser — authenticated by a per-user bearer token instead of
// a Supabase session, so this uses the service-role client and scopes
// everything manually to the token's owner.
export async function POST(request: Request) {
  if (!hasSupabaseConfig()) {
    return NextResponse.json({ error: "Supabase non configurato" }, { status: 503 });
  }

  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice("Bearer ".length) : null;
  if (!token) return NextResponse.json({ error: "Token mancante" }, { status: 401 });

  const admin = createSupabaseServerClient();
  const { data: account } = await admin
    .from("connected_accounts")
    .select("user_id")
    .eq("provider", "apple_health")
    .eq("external_account_id", hashIngestToken(token))
    .maybeSingle();

  if (!account) return NextResponse.json({ error: "Token non valido" }, { status: 401 });

  const json = await request.json();
  const parsed = bodySchema.safeParse(json.metrics ? json : { metrics: [json] });
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dati non validi" }, { status: 400 });
  }

  const rows = parsed.data.metrics.map((m) => ({
    user_id: account.user_id,
    metric_type: m.metric_type,
    value: m.value,
    recorded_at: m.recorded_at,
    source: "apple_health" as const,
  }));

  const { error } = await admin.from("body_metrics").insert(rows);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await admin
    .from("connected_accounts")
    .update({ last_synced_at: new Date().toISOString(), status: "connected", last_error: null })
    .eq("provider", "apple_health")
    .eq("external_account_id", hashIngestToken(token));

  return NextResponse.json({ ok: true, inserted: rows.length });
}
