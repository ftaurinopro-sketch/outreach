import type { SupabaseClient } from "@supabase/supabase-js";

export type TrainingSession = {
  id: string;
  source: "strava" | "garmin" | "hevy" | "manual";
  external_id: string;
  started_at: string;
  duration_seconds: number;
  distance_meters: number | null;
  activity_type: string;
  name: string;
};

export async function getRecentSessions(supabase: SupabaseClient, userId: string, limit = 15): Promise<TrainingSession[]> {
  const { data } = await supabase
    .from("training_sessions")
    .select("id, source, external_id, started_at, duration_seconds, distance_meters, activity_type, name")
    .eq("user_id", userId)
    .order("started_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}

export async function getSessionById(supabase: SupabaseClient, userId: string, id: string): Promise<TrainingSession | null> {
  const { data } = await supabase
    .from("training_sessions")
    .select("id, source, external_id, started_at, duration_seconds, distance_meters, activity_type, name")
    .eq("user_id", userId)
    .eq("id", id)
    .maybeSingle();
  return data ?? null;
}
