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
