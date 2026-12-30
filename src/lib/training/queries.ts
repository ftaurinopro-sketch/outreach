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

export type TrainingCategory = "running" | "cycling" | "swimming" | "strength" | "other";

// Free-text activity_type from whichever source synced it (Garmin, Strava,
// Hevy...) — classify by keyword rather than a fixed enum, since each API
// spells it differently ("running", "Run", "strength_training"...).
function classifyActivity(activityType: string): TrainingCategory {
  const t = activityType.toLowerCase();
  if (/run/.test(t)) return "running";
  if (/swim/.test(t)) return "swimming";
  if (/(cycl|bike|ride)/.test(t)) return "cycling";
  if (/(strength|weight|gym|hiit|functional)/.test(t)) return "strength";
  return "other";
}

export type WeeklyVolumeTrend = {
  avgWeeklyHoursLast4: number;
  avgWeeklyHoursPrev4: number;
  hasAnyData: boolean;
  categoryHoursLast4: Record<TrainingCategory, number>;
};

// Two trailing 4-week windows (last 28 days, and the 28 before that) — used
// both for the "building / stable / recovering" general-phase read and for
// the per-race-type readiness estimate, so the two stay consistent with
// each other. Also split by category, so the readiness estimate can be
// scoped to the sport it's actually about (running volume for a 10k, not
// total gym time).
export async function getWeeklyVolumeTrend(supabase: SupabaseClient, userId: string): Promise<WeeklyVolumeTrend> {
  const since = new Date();
  since.setDate(since.getDate() - 56);

  const { data } = await supabase
    .from("training_sessions")
    .select("started_at, duration_seconds, activity_type")
    .eq("user_id", userId)
    .gte("started_at", since.toISOString());

  const rows = data ?? [];
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 28);
  const cutoffTime = cutoff.getTime();

  let last4Seconds = 0;
  let prev4Seconds = 0;
  const categorySecondsLast4: Record<TrainingCategory, number> = { running: 0, cycling: 0, swimming: 0, strength: 0, other: 0 };
  for (const row of rows) {
    const t = new Date(row.started_at).getTime();
    if (t >= cutoffTime) {
      last4Seconds += row.duration_seconds;
      categorySecondsLast4[classifyActivity(row.activity_type)] += row.duration_seconds;
    } else prev4Seconds += row.duration_seconds;
  }

  return {
    avgWeeklyHoursLast4: Number((last4Seconds / 3600 / 4).toFixed(1)),
    avgWeeklyHoursPrev4: Number((prev4Seconds / 3600 / 4).toFixed(1)),
    hasAnyData: rows.length > 0,
    categoryHoursLast4: {
      running: Number((categorySecondsLast4.running / 3600 / 4).toFixed(1)),
      cycling: Number((categorySecondsLast4.cycling / 3600 / 4).toFixed(1)),
      swimming: Number((categorySecondsLast4.swimming / 3600 / 4).toFixed(1)),
      strength: Number((categorySecondsLast4.strength / 3600 / 4).toFixed(1)),
      other: Number((categorySecondsLast4.other / 3600 / 4).toFixed(1)),
    },
  };
}
