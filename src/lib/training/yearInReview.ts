import type { SupabaseClient } from "@supabase/supabase-js";
import { normalizeSport, type Sport } from "./sport";

export type YearDay = { date: string; minutes: number; sport: Sport | null };
export type MonthHours = { month: number; label: string; hours: number };
export type SportHours = { sport: Sport; hours: number; sessions: number };

export type YearInReview = {
  year: number;
  byDay: YearDay[];
  byMonth: MonthHours[];
  bySport: SportHours[];
  totalHours: number;
  totalSessions: number;
  longestStreakDays: number;
  biggestWeekHours: number;
  biggestWeekLabel: string | null;
};

const MONTH_LABELS = ["Gen", "Feb", "Mar", "Apr", "Mag", "Giu", "Lug", "Ago", "Set", "Ott", "Nov", "Dic"];

export async function getYearInReview(supabase: SupabaseClient, userId: string, year?: number): Promise<YearInReview> {
  const y = year ?? new Date().getFullYear();
  const yearStart = new Date(Date.UTC(y, 0, 1));
  const yearEnd = new Date(Date.UTC(y, 11, 31, 23, 59, 59));
  const today = new Date();
  const lastDay = yearEnd < today ? yearEnd : today;

  const { data } = await supabase
    .from("training_sessions")
    .select("started_at, duration_seconds, activity_type")
    .eq("user_id", userId)
    .gte("started_at", yearStart.toISOString())
    .lte("started_at", yearEnd.toISOString())
    .order("started_at", { ascending: true });

  const rows = data ?? [];

  const minutesByDay = new Map<string, number>();
  const sportMinutesByDay = new Map<string, Map<Sport, number>>();
  const monthSeconds = new Array(12).fill(0);
  const sportSeconds = new Map<Sport, number>();
  const sportSessions = new Map<Sport, number>();
  let totalSeconds = 0;

  for (const row of rows) {
    const day = row.started_at.slice(0, 10);
    const minutes = row.duration_seconds / 60;
    const sport = normalizeSport(row.activity_type);
    const month = new Date(row.started_at).getUTCMonth();

    minutesByDay.set(day, (minutesByDay.get(day) ?? 0) + minutes);
    if (!sportMinutesByDay.has(day)) sportMinutesByDay.set(day, new Map());
    const dayMap = sportMinutesByDay.get(day)!;
    dayMap.set(sport, (dayMap.get(sport) ?? 0) + minutes);

    monthSeconds[month] += row.duration_seconds;
    sportSeconds.set(sport, (sportSeconds.get(sport) ?? 0) + row.duration_seconds);
    sportSessions.set(sport, (sportSessions.get(sport) ?? 0) + 1);
    totalSeconds += row.duration_seconds;
  }

  const byDay: YearDay[] = [];
  const cursor = new Date(yearStart);
  while (cursor <= lastDay) {
    const key = cursor.toISOString().slice(0, 10);
    const minutes = Math.round(minutesByDay.get(key) ?? 0);
    let dominant: Sport | null = null;
    const dayMap = sportMinutesByDay.get(key);
    if (dayMap && dayMap.size > 0) {
      dominant = [...dayMap.entries()].sort((a, b) => b[1] - a[1])[0][0];
    }
    byDay.push({ date: key, minutes, sport: dominant });
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  const byMonth: MonthHours[] = monthSeconds.map((s, i) => ({ month: i, label: MONTH_LABELS[i], hours: Number((s / 3600).toFixed(1)) }));
  const bySport: SportHours[] = [...sportSeconds.entries()]
    .map(([sport, s]) => ({ sport, hours: Number((s / 3600).toFixed(1)), sessions: sportSessions.get(sport) ?? 0 }))
    .sort((a, b) => b.hours - a.hours);

  // Longest streak of consecutive trained days.
  let longestStreak = 0;
  let currentStreak = 0;
  for (const d of byDay) {
    if (d.minutes > 0) {
      currentStreak += 1;
      longestStreak = Math.max(longestStreak, currentStreak);
    } else {
      currentStreak = 0;
    }
  }

  // Biggest ISO-ish week (Mon-Sun buckets) by total minutes.
  const weekMinutes = new Map<string, number>();
  for (const d of byDay) {
    const date = new Date(`${d.date}T00:00:00Z`);
    const dow = (date.getUTCDay() + 6) % 7; // 0 = Monday
    const monday = new Date(date);
    monday.setUTCDate(date.getUTCDate() - dow);
    const key = monday.toISOString().slice(0, 10);
    weekMinutes.set(key, (weekMinutes.get(key) ?? 0) + d.minutes);
  }
  let biggestWeekKey: string | null = null;
  let biggestWeekMinutes = 0;
  for (const [key, minutes] of weekMinutes) {
    if (minutes > biggestWeekMinutes) {
      biggestWeekMinutes = minutes;
      biggestWeekKey = key;
    }
  }
  const biggestWeekLabel = biggestWeekKey
    ? `settimana del ${new Date(`${biggestWeekKey}T00:00:00Z`).toLocaleDateString("it-IT", { day: "numeric", month: "short" })}`
    : null;

  return {
    year: y,
    byDay,
    byMonth,
    bySport,
    totalHours: Math.round(totalSeconds / 3600),
    totalSessions: rows.length,
    longestStreakDays: longestStreak,
    biggestWeekHours: Number((biggestWeekMinutes / 60).toFixed(1)),
    biggestWeekLabel,
  };
}
