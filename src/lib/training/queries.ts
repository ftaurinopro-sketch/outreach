import type { SupabaseClient } from "@supabase/supabase-js";

export type DayVolume = { date: string; minutes: number };

export async function getTrainingHeatmap(
  supabase: SupabaseClient,
  userId: string,
  days = 182
): Promise<{ byDay: DayVolume[]; totalHours: number; totalSessions: number }> {
  const since = new Date();
  since.setDate(since.getDate() - days);

  const { data } = await supabase
    .from("training_sessions")
    .select("started_at, duration_seconds")
    .eq("user_id", userId)
    .gte("started_at", since.toISOString())
    .order("started_at", { ascending: true });

  const rows = data ?? [];
  const minutesByDay = new Map<string, number>();
  for (const row of rows) {
    const day = row.started_at.slice(0, 10);
    minutesByDay.set(day, (minutesByDay.get(day) ?? 0) + row.duration_seconds / 60);
  }

  const byDay: DayVolume[] = [];
  const cursor = new Date(since);
  const today = new Date();
  while (cursor <= today) {
    const key = cursor.toISOString().slice(0, 10);
    byDay.push({ date: key, minutes: Math.round(minutesByDay.get(key) ?? 0) });
    cursor.setDate(cursor.getDate() + 1);
  }

  const totalSeconds = rows.reduce((sum, r) => sum + r.duration_seconds, 0);
  return { byDay, totalHours: Math.round(totalSeconds / 3600), totalSessions: rows.length };
}

export type WeeklyVolumeTrend = { avgWeeklyHoursLast4: number; avgWeeklyHoursPrev4: number; hasAnyData: boolean };

// Two trailing 4-week windows (last 28 days, and the 28 before that) — used
// both for the "building / stable / recovering" general-phase read and for
// the per-race-type readiness estimate, so the two stay consistent with
// each other.
export async function getWeeklyVolumeTrend(supabase: SupabaseClient, userId: string): Promise<WeeklyVolumeTrend> {
  const since = new Date();
  since.setDate(since.getDate() - 56);

  const { data } = await supabase
    .from("training_sessions")
    .select("started_at, duration_seconds")
    .eq("user_id", userId)
    .gte("started_at", since.toISOString());

  const rows = data ?? [];
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 28);
  const cutoffTime = cutoff.getTime();

  let last4Seconds = 0;
  let prev4Seconds = 0;
  for (const row of rows) {
    const t = new Date(row.started_at).getTime();
    if (t >= cutoffTime) last4Seconds += row.duration_seconds;
    else prev4Seconds += row.duration_seconds;
  }

  return {
    avgWeeklyHoursLast4: Number((last4Seconds / 3600 / 4).toFixed(1)),
    avgWeeklyHoursPrev4: Number((prev4Seconds / 3600 / 4).toFixed(1)),
    hasAnyData: rows.length > 0,
  };
}
