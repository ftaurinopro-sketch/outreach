import { createSupabaseUserClient } from "@/lib/supabase/user";
import { getMonthCalendar } from "@/lib/training/calendar";
import { getYearInReview } from "@/lib/training/yearInReview";
import { getRecentSessions } from "@/lib/training/sessionDetail";
import { type RaceRow } from "@/lib/races/types";
import AllRacesTimeline from "@/components/AllRacesTimeline";
import MonthCalendarGrid from "@/components/MonthCalendarGrid";
import YearInReviewSection from "@/components/YearInReviewSection";
import RecentSessionsList from "@/components/RecentSessionsList";

export default async function StoricoPage() {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const now = new Date();
  const { data: races } = await supabase.from("races").select("*").order("race_date", { ascending: true });
  const [calendar, yearReview, recentSessions] = await Promise.all([
    getMonthCalendar(supabase, user.id, now.getFullYear(), now.getMonth()),
    getYearInReview(supabase, user.id, now.getFullYear()),
    getRecentSessions(supabase, user.id),
  ]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
      <h1 className="text-xl font-semibold text-[var(--foreground)]">Piano & storico</h1>
      <p className="mt-1 text-sm text-[var(--foreground-muted)]">Le tue gare, il mese in corso, l&apos;anno intero.</p>

      <p className="mb-2 mt-6 text-xs font-medium uppercase tracking-wide text-[var(--foreground-muted)]">Piano gara</p>
      <AllRacesTimeline races={(races ?? []) as RaceRow[]} />

      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--foreground-muted)]">Questo mese</p>
      <MonthCalendarGrid calendar={calendar} />

      <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--foreground-muted)]">Anno in rassegna</p>
      <YearInReviewSection data={yearReview} />

      <p className="mb-2 mt-6 text-xs font-medium uppercase tracking-wide text-[var(--foreground-muted)]">Sessioni recenti</p>
      <RecentSessionsList sessions={recentSessions} />
    </div>
  );
}
