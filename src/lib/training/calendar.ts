import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeSport, type Sport } from "./sport";

export type CalendarSession = { name: string; sport: Sport; minutes: number };
export type CalendarMonth = {
  year: number;
  month: number; // 0-11
  label: string;
  byDay: Map<string, CalendarSession[]>;
};

export async function getMonthCalendar(supabase: SupabaseClient, userId: string, year: number, month: number): Promise<CalendarMonth> {
  const start = new Date(Date.UTC(year, month, 1));
  const end = new Date(Date.UTC(year, month + 1, 1));

  const { data } = await supabase
    .from("training_sessions")
    .select("started_at, duration_seconds, activity_type, name")
    .eq("user_id", userId)
    .gte("started_at", start.toISOString())
    .lt("started_at", end.toISOString())
    .order("started_at", { ascending: true });

  const byDay = new Map<string, CalendarSession[]>();
  for (const row of data ?? []) {
    const day = row.started_at.slice(0, 10);
    if (!byDay.has(day)) byDay.set(day, []);
    byDay.get(day)!.push({
      name: row.name || "Sessione",
      sport: normalizeSport(row.activity_type),
      minutes: Math.round(row.duration_seconds / 60),
    });
  }

  return {
    year,
    month,
    label: start.toLocaleDateString("it-IT", { month: "long", year: "numeric" }),
    byDay,
  };
}
