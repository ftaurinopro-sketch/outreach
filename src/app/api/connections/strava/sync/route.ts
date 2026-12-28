import { NextResponse } from "next/server";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { fetchStravaActivitiesSince, getValidStravaAccessToken } from "@/lib/integrations/strava";

const DEFAULT_LOOKBACK_DAYS = 180;

export async function POST() {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const accessToken = await getValidStravaAccessToken(supabase, user.id);
  if (!accessToken) {
    return NextResponse.json({ error: "Strava non collegato o token non valido — ricollega in Connessioni." }, { status: 400 });
  }

  const { data: lastSession } = await supabase
    .from("training_sessions")
    .select("started_at")
    .eq("user_id", user.id)
    .eq("source", "strava")
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const after = lastSession
    ? Math.floor(new Date(lastSession.started_at).getTime() / 1000)
    : Math.floor(Date.now() / 1000) - DEFAULT_LOOKBACK_DAYS * 86400;

  const activities = await fetchStravaActivitiesSince(accessToken, after);

  if (activities.length > 0) {
    const rows = activities.map((a) => ({
      user_id: user.id,
      source: "strava" as const,
      external_id: String(a.id),
      started_at: a.start_date,
      duration_seconds: a.moving_time,
      distance_meters: a.distance,
      activity_type: a.sport_type ?? a.type ?? "other",
      name: a.name,
    }));
    const { error } = await supabase.from("training_sessions").upsert(rows, { onConflict: "user_id,source,external_id" });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, synced: activities.length });
}
