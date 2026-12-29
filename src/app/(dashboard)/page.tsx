import Link from "next/link";
import { Link2 } from "lucide-react";
import { createSupabaseUserClient, getCurrentUser } from "@/lib/supabase/user";
import { hasSupabaseConfig } from "@/lib/supabase/server";
import { getRecentMetrics, latestAndDelta } from "@/lib/bodyMetrics/queries";
import { computeRecoveryScore } from "@/lib/bodyMetrics/recovery";
import { isSuperadminUser } from "@/lib/auth/superadmin";
import { listAthletes } from "@/lib/auth/listAthletes";
import { daysUntil, type RaceRow } from "@/lib/races/types";
import { getTrainingHeatmap, getWeeklyVolumeTrend } from "@/lib/training/queries";
import { getRecentSessions } from "@/lib/training/sessionDetail";
import { buildGeneralPhase, buildReadinessList } from "@/lib/training/readiness";
import { getValidStravaAccessToken, fetchStravaActivityStreams } from "@/lib/integrations/strava";
import RecoveryRing from "@/components/RecoveryRing";
import AddMetricSheet from "@/components/AddMetricSheet";
import RaceCountdownCard from "@/components/RaceCountdownCard";
import AddRaceSheet from "@/components/AddRaceSheet";
import GeneralReadinessCard from "@/components/GeneralReadinessCard";
import WeeklyVolumeCard from "@/components/WeeklyVolumeCard";
import LastWorkoutCard from "@/components/LastWorkoutCard";
import DailyChecklist from "@/components/DailyChecklist";

export default async function HomePage() {
  const supabase = await createSupabaseUserClient();
  const user = await getCurrentUser();

  if (!user) return null;

  const metrics = await getRecentMetrics(supabase, user.id, 30);

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const isSuperadmin = isSuperadminUser(user.email, profile?.role);
  const athletes = isSuperadmin && hasSupabaseConfig() ? await listAthletes(user.id) : [];

  const { data: races } = await supabase.from("races").select("*").order("race_date", { ascending: true });
  const recoveryResult = computeRecoveryScore(metrics);
  const [heatmap, lastSessions] = await Promise.all([
    getTrainingHeatmap(supabase, user.id),
    getRecentSessions(supabase, user.id, 1),
  ]);

  const lastSession = lastSessions[0] ?? null;
  let routeLatLng: [number, number][] | null = null;
  if (lastSession?.source === "strava") {
    const token = await getValidStravaAccessToken(supabase, user.id);
    if (token) {
      const streams = await fetchStravaActivityStreams(token, lastSession.external_id);
      routeLatLng = streams?.latlng?.data ?? null;
    }
  }

  // The headline leads with recovery whenever we can say anything about it —
  // wearable-reported or computed from raw HRV/RHR/sleep, since that's the
  // single most actionable number on the page. The facts line underneath is
  // the headline's receipts — the real numbers that back it up.
  let headlineLead = "Il tuo corpo, oggi.";
  let headlineAccent = "";
  let headlineColor = "var(--accent)";
  if (recoveryResult) {
    headlineLead = `Il recovery è a ${recoveryResult.score}.`;
    const topDriver = recoveryResult.drivers[0];
    headlineAccent = topDriver
      ? `${topDriver.label} ${topDriver.detail}.`
      : recoveryResult.score >= 67
        ? "Pronto a spingere."
        : recoveryResult.score >= 34
          ? "Recupero parziale."
          : "Serve riposo.";
    headlineColor = recoveryResult.score >= 67 ? "var(--status-good)" : recoveryResult.score >= 34 ? "var(--status-warning)" : "var(--status-critical)";
  }

  const hasUpcomingRace = (races ?? []).some((r) => daysUntil(r.race_date) >= 0);
  const weeklyTrend = hasUpcomingRace ? null : await getWeeklyVolumeTrend(supabase, user.id);
  const generalPhase = weeklyTrend ? buildGeneralPhase(weeklyTrend) : null;
  const readiness = weeklyTrend ? buildReadinessList(weeklyTrend.avgWeeklyHoursLast4) : [];

  const weight = latestAndDelta(metrics.weight_kg);
  const recoveryHistory = (metrics.recovery_score ?? []).slice(-14).map((p) => p.value);

  const hasAnyData = Object.keys(metrics).length > 0;

  const thisWeekMinutes = (() => {
    const todayKey = new Date().toISOString().slice(0, 10);
    const monday = new Date();
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
    const mondayKey = monday.toISOString().slice(0, 10);
    return heatmap.byDay.filter((d) => d.date >= mondayKey && d.date <= todayKey).reduce((sum, d) => sum + d.minutes, 0);
  })();

  const facts = [
    `${Math.round(thisWeekMinutes / 60)}h questa settimana`,
    weight.latest !== null ? `${weight.latest} kg` : null,
    hasUpcomingRace ? `${daysUntil((races as RaceRow[])[0].race_date)}g alla gara` : null,
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-5 py-5 lg:px-8 lg:py-6">
      <header className="mb-5">
        <p className="text-xs uppercase tracking-wide text-[var(--foreground-muted)]">
          {new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <h1 className="mt-1 text-2xl font-semibold leading-snug tracking-tight text-[var(--foreground)] lg:text-3xl">
          {headlineLead} {headlineAccent && <span style={{ color: headlineColor }}>{headlineAccent}</span>}
        </h1>
        {facts.length > 0 && <p className="mt-1.5 text-sm text-[var(--foreground-muted)]">{facts.join(" / ")}</p>}
      </header>

      {!hasUpcomingRace && <AddRaceSheet currentUserId={user.id} athletes={athletes} variant="required" />}

      {!hasAnyData && (
        <Link
          href="/connections"
          className="mb-4 flex items-center gap-3 rounded-[var(--card-radius)] border p-4 text-sm"
          style={{ background: "var(--card-bg)", borderColor: "var(--card-border)", backdropFilter: "blur(var(--card-blur))" }}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" style={{ backgroundColor: "rgba(107,147,255,0.15)" }}>
            <Link2 className="h-4 w-4" style={{ color: "var(--accent)" }} />
          </span>
          <span>
            <span className="font-medium text-[var(--foreground)]">Collega i tuoi dispositivi</span>
            <br />
            <span className="text-[var(--foreground-muted)]">Hevy, Strava, Garmin o Apple Watch — o aggiungi dati a mano col +</span>
          </span>
        </Link>
      )}

      <div className="enter-stagger grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="flex flex-col gap-3 lg:col-span-5">
          <RecoveryRing score={recoveryResult?.score ?? null} drivers={recoveryResult?.drivers} source={recoveryResult?.source} history={recoveryHistory} />
          <WeeklyVolumeCard byDay={heatmap.byDay} />
        </div>

        <div className="flex flex-col gap-3 lg:col-span-7">
          <LastWorkoutCard session={lastSession} routeLatLng={routeLatLng} />
          <div className="grid grid-cols-2 gap-3">
            {hasUpcomingRace ? (
              <RaceCountdownCard races={(races ?? []) as RaceRow[]} />
            ) : generalPhase ? (
              <GeneralReadinessCard phase={generalPhase} readiness={readiness} />
            ) : (
              <div />
            )}
            <DailyChecklist />
          </div>
        </div>
      </div>

      {hasUpcomingRace && <AddRaceSheet currentUserId={user.id} athletes={athletes} />}
      <AddMetricSheet />
    </div>
  );
}
