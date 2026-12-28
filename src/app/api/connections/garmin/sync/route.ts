import { NextResponse } from "next/server";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { decryptSecret } from "@/lib/crypto";
import { exchangeApiKeyForToken, fetchGarminMetrics, fetchGarminActivities, GarminAuthError } from "@/lib/integrations/garminPersonal";

const SYNC_DAYS = 14;

// Pulls the last two weeks on every call rather than tracking a cursor —
// Garmin's Personal API access token can't be refreshed (it expires after
// 24h with no refresh token, see garminPersonal.ts), so each sync already
// re-authenticates from the stored personal key; re-pulling a couple of
// weeks is cheap and self-heals any gap from a missed day, at the cost of
// re-fetching data the upsert below then just overwrites as a no-op.
export async function POST() {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const { data: account } = await supabase
    .from("connected_accounts")
    .select("encrypted_credentials")
    .eq("user_id", user.id)
    .eq("provider", "garmin")
    .maybeSingle();

  if (!account?.encrypted_credentials) {
    return NextResponse.json({ error: "Garmin non collegato" }, { status: 400 });
  }

  let apiKey: string;
  try {
    const parsed = JSON.parse(decryptSecret(account.encrypted_credentials)) as { api_key: string };
    apiKey = parsed.api_key;
  } catch {
    return NextResponse.json({ error: "Credenziali Garmin illeggibili — ricollega." }, { status: 500 });
  }

  let accessToken: string;
  try {
    accessToken = await exchangeApiKeyForToken(apiKey);
  } catch (e) {
    const message = e instanceof GarminAuthError ? e.message : "Errore di autenticazione Garmin.";
    await supabase.from("connected_accounts").update({ status: "error", last_error: message }).eq("user_id", user.id).eq("provider", "garmin");
    return NextResponse.json({ error: message }, { status: 502 });
  }

  const end = new Date();
  const start = new Date(end);
  start.setUTCDate(start.getUTCDate() - SYNC_DAYS);
  const startDate = start.toISOString().slice(0, 10);
  const endDate = end.toISOString().slice(0, 10);

  const [metrics, activities] = await Promise.all([
    fetchGarminMetrics(accessToken, startDate, endDate),
    fetchGarminActivities(accessToken, startDate, endDate),
  ]);

  if (metrics.length > 0) {
    const rows = metrics.map((m) => ({ user_id: user.id, metric_type: m.metric_type, value: m.value, recorded_at: m.recorded_at, source: "garmin" as const }));
    const { error } = await supabase.from("body_metrics").upsert(rows, { onConflict: "user_id,metric_type,recorded_at,source" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (activities.length > 0) {
    const rows = activities.map((a) => ({
      user_id: user.id,
      source: "garmin" as const,
      external_id: a.external_id,
      started_at: a.started_at,
      duration_seconds: a.duration_seconds,
      distance_meters: a.distance_meters,
      activity_type: a.activity_type,
      name: a.name,
    }));
    const { error } = await supabase.from("training_sessions").upsert(rows, { onConflict: "user_id,source,external_id" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await supabase
    .from("connected_accounts")
    .update({ status: "connected", last_error: null, last_synced_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .eq("provider", "garmin");

  return NextResponse.json({ ok: true, metrics: metrics.length, activities: activities.length });
}
