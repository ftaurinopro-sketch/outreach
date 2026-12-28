import Link from "next/link";
import { Link2 } from "lucide-react";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { hasSupabaseConfig } from "@/lib/supabase/server";
import { getRecentMetrics, latestAndDelta } from "@/lib/bodyMetrics/queries";
import { buildInsightHeadline } from "@/lib/bodyMetrics/insight";
import { METRIC_LABELS, METRIC_UNITS } from "@/lib/bodyMetrics/types";
import { isSuperadminUser } from "@/lib/auth/superadmin";
import { listAthletes } from "@/lib/auth/listAthletes";
import { daysUntil, type RaceRow } from "@/lib/races/types";
import { getTrainingHeatmap, getWeeklyVolumeTrend } from "@/lib/training/queries";
import { buildGeneralPhase, buildReadinessList } from "@/lib/training/readiness";
import RecoveryRing from "@/components/RecoveryRing";
import StatTile from "@/components/StatTile";
import TrendChart from "@/components/TrendChart";
import AddMetricSheet from "@/components/AddMetricSheet";
import RaceCountdownCard from "@/components/RaceCountdownCard";
import AddRaceSheet from "@/components/AddRaceSheet";
import TrainingHeatmap from "@/components/TrainingHeatmap";
import GeneralReadinessCard from "@/components/GeneralReadinessCard";

const PROVIDER_LABELS: Record<string, string> = {
  hevy: "Hevy",
  strava: "Strava",
  garmin: "Garmin",
  apple_health: "Apple Watch",
  android_health: "Android Health",
  ios_health: "iPhone (Salute)",
};

export default async function HomePage() {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const metrics = await getRecentMetrics(supabase, user.id, 30);
  const { data: connectedAccounts } = await supabase
    .from("connected_accounts")
    .select("provider, status")
    .eq("user_id", user.id);

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const isSuperadmin = isSuperadminUser(user.email, profile?.role);
  const athletes = isSuperadmin && hasSupabaseConfig() ? await listAthletes(user.id) : [];

  const { data: races } = await supabase.from("races").select("*").order("race_date", { ascending: true });
  const headline = buildInsightHeadline(metrics);
  const heatmap = await getTrainingHeatmap(supabase, user.id);
  const hasUpcomingRace = (races ?? []).some((r) => daysUntil(r.race_date) >= 0);
  const weeklyTrend = hasUpcomingRace ? null : await getWeeklyVolumeTrend(supabase, user.id);
  const generalPhase = weeklyTrend ? buildGeneralPhase(weeklyTrend) : null;
  const readiness = weeklyTrend ? buildReadinessList(weeklyTrend.avgWeeklyHoursLast4) : [];

  const recovery = latestAndDelta(metrics.recovery_score);
  const weight = latestAndDelta(metrics.weight_kg);
  const bodyFat = latestAndDelta(metrics.body_fat_pct);
  const restingHr = latestAndDelta(metrics.resting_hr);
  const hrv = latestAndDelta(metrics.hrv_ms);
  const sleep = latestAndDelta(metrics.sleep_hours);
  const steps = latestAndDelta(metrics.steps);

  const hasAnyData = Object.keys(metrics).length > 0;
  const connectedSet = new Set((connectedAccounts ?? []).map((c) => c.provider));

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-8">
      <header className="mb-6">
        <p className="text-xs uppercase tracking-wide text-[var(--foreground-muted)]">
          {new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <h1 className="mt-1 text-xl font-semibold leading-snug text-[var(--foreground)]">
          {headline ?? "Il tuo corpo, oggi."}
        </h1>
      </header>

      {!hasAnyData && (
        <Link
          href="/connections"
          className="mb-6 flex items-center gap-3 rounded-xl border border-white/10 bg-[var(--surface)] p-4 text-sm"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--series-blue)]/15">
            <Link2 className="h-4 w-4" style={{ color: "var(--series-blue)" }} />
          </span>
          <span>
            <span className="font-medium text-[var(--foreground)]">Collega i tuoi dispositivi</span>
            <br />
            <span className="text-[var(--foreground-muted)]">Hevy, Strava, Garmin o Apple Watch — o aggiungi dati a mano col +</span>
          </span>
        </Link>
      )}

      <div className="mb-6">
        <RecoveryRing score={recovery.latest} />
      </div>

      {hasUpcomingRace ? (
        <RaceCountdownCard races={(races ?? []) as RaceRow[]} />
      ) : generalPhase ? (
        <GeneralReadinessCard phase={generalPhase} readiness={readiness} />
      ) : (
        <div className="mb-5 rounded-xl border border-dashed border-white/15 bg-[var(--surface)] p-4">
          <p className="text-sm text-[var(--foreground-muted)]">
            Nessuna gara in programma — aggiungine una, o collega Strava per vedere qui in che fase ti trovi.
          </p>
        </div>
      )}
      <AddRaceSheet currentUserId={user.id} athletes={athletes} />

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatTile label={METRIC_LABELS.weight_kg} value={weight.latest} unit={METRIC_UNITS.weight_kg} delta={weight.deltaVs7d} goodDirection="down" />
        <StatTile label={METRIC_LABELS.body_fat_pct} value={bodyFat.latest} unit={METRIC_UNITS.body_fat_pct} delta={bodyFat.deltaVs7d} goodDirection="down" />
        <StatTile label={METRIC_LABELS.resting_hr} value={restingHr.latest} unit={METRIC_UNITS.resting_hr} delta={restingHr.deltaVs7d} goodDirection="down" />
        <StatTile label={METRIC_LABELS.hrv_ms} value={hrv.latest} unit={METRIC_UNITS.hrv_ms} delta={hrv.deltaVs7d} goodDirection="up" />
        <StatTile label={METRIC_LABELS.sleep_hours} value={sleep.latest} unit={METRIC_UNITS.sleep_hours} delta={sleep.deltaVs7d} goodDirection="up" />
        <StatTile label={METRIC_LABELS.steps} value={steps.latest} unit={METRIC_UNITS.steps} delta={steps.deltaVs7d} goodDirection="up" />
      </div>

      {metrics.weight_kg && metrics.weight_kg.length >= 2 && (
        <div className="mb-6 rounded-xl border border-white/10 bg-[var(--surface)] p-4">
          <p className="mb-3 text-sm font-medium text-[var(--foreground)]">Peso — ultimi 30 giorni</p>
          <TrendChart points={metrics.weight_kg.map((p) => ({ date: p.recorded_at, value: p.value }))} unit=" kg" />
        </div>
      )}

      <TrainingHeatmap
        byDay={heatmap.byDay}
        totalHours={heatmap.totalHours}
        totalSessions={heatmap.totalSessions}
        stravaConnected={connectedSet.has("strava")}
      />

      <div className="mb-6 rounded-xl border border-white/10 bg-[var(--surface)] p-4">
        <p className="mb-3 text-sm font-medium text-[var(--foreground)]">Dispositivi collegati</p>
        <div className="flex flex-wrap gap-2">
          {Object.entries(PROVIDER_LABELS).map(([key, label]) => {
            const connected = connectedSet.has(key);
            return (
              <Link
                key={key}
                href="/connections"
                className="rounded-full border px-3 py-1.5 text-xs font-medium"
                style={{
                  borderColor: connected ? "var(--status-good)" : "rgba(255,255,255,0.1)",
                  color: connected ? "var(--status-good)" : "var(--foreground-muted)",
                }}
              >
                {connected ? "● " : "○ "}
                {label}
              </Link>
            );
          })}
        </div>
      </div>

      <AddMetricSheet />
    </div>
  );
}
