import { Flag, CalendarDays, BarChart3, History } from "lucide-react";
import { createSupabaseUserClient, getCurrentUser } from "@/lib/supabase/user";
import { getMonthCalendar } from "@/lib/training/calendar";
import { getYearInReview } from "@/lib/training/yearInReview";
import { getRecentSessions } from "@/lib/training/sessionDetail";
import { type RaceRow } from "@/lib/races/types";
import AllRacesTimeline from "@/components/AllRacesTimeline";
import SeasonTimelineBar from "@/components/SeasonTimelineBar";
import MonthCalendarGrid from "@/components/MonthCalendarGrid";
import YearInReviewSection from "@/components/YearInReviewSection";
import RecentSessionsList from "@/components/RecentSessionsList";
import SectionHeader from "@/components/SectionHeader";

export default async function StoricoPage() {
  const supabase = await createSupabaseUserClient();
  const user = await getCurrentUser();
  if (!user) return null;

  const now = new Date();
  const { data: races } = await supabase.from("races").select("*").order("race_date", { ascending: true });
  const [calendar, yearReview, recentSessions] = await Promise.all([
    getMonthCalendar(supabase, user.id, now.getFullYear(), now.getMonth()),
    getYearInReview(supabase, user.id, now.getFullYear()),
    getRecentSessions(supabase, user.id),
  ]);

  return (
    <div className="mx-auto max-w-5xl px-5 py-5 lg:px-8 lg:py-6">
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)] lg:text-3xl">Piano & storico</h1>
      <p className="mt-1 text-sm text-[var(--foreground-muted)]">
        {calendar.byDay.size} giorni con dati / {yearReview.totalSessions} sessioni nel {now.getFullYear()} / {recentSessions.length} recenti
      </p>

      <SectionHeader icon={Flag} label="Piano gara" />
      <SeasonTimelineBar races={(races ?? []) as RaceRow[]} />
      <AllRacesTimeline races={(races ?? []) as RaceRow[]} />

      <SectionHeader icon={CalendarDays} label="Questo mese" />
      <MonthCalendarGrid calendar={calendar} />

      <SectionHeader icon={BarChart3} label="Anno in rassegna" />
      <YearInReviewSection data={yearReview} />

      <SectionHeader icon={History} label="Sessioni recenti" />
      <RecentSessionsList sessions={recentSessions} />
    </div>
  );
}
