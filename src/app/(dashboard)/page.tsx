import Link from "next/link";
import { Link2 } from "lucide-react";
import { createSupabaseUserClient, getCurrentUser } from "@/lib/supabase/user";
import { hasSupabaseConfig } from "@/lib/supabase/server";
import { getRecentMetrics, latestAndDelta } from "@/lib/bodyMetrics/queries";
import { buildInsightHeadline } from "@/lib/bodyMetrics/insight";
import { computeRecoveryScore } from "@/lib/bodyMetrics/recovery";
import { METRIC_LABELS, METRIC_UNITS } from "@/lib/bodyMetrics/types";
import { isSuperadminUser } from "@/lib/auth/superadmin";
import { listAthletes } from "@/lib/auth/listAthletes";
import { daysUntil, type RaceRow } from "@/lib/races/types";
import { getTrainingHeatmap, getWeeklyVolumeTrend } from "@/lib/training/queries";
import { buildGeneralPhase, buildReadinessList } from "@/lib/training/readiness";
import RecoveryRing from "@/components/RecoveryRing";
import StatTile from "@/components/StatTile";
import MetricsTrendCard from "@/components/MetricsTrendCard";
import AddMetricSheet from "@/components/AddMetricSheet";
import RaceCountdownCard from "@/components/RaceCountdownCard";
import AddRaceSheet from "@/components/AddRaceSheet";
import TrainingHeatmap from "@/components/TrainingHeatmap";
import GeneralReadinessCard from "@/components/GeneralReadinessCard";
import GlassCard from "@/components/GlassCard";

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
  const user = await getCurrentUser();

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
  const recoveryResult = computeRecoveryScore(metrics);

  // The headline leads with recovery whenever we can say anything about it —
  // wearable-reported or computed from raw HRV/RHR/sleep — since that's the
  // single most actionable number on the page; otherwise falls back to
  // whatever buildInsightHeadline can tell from the next metric in its
  // priority order.
  let headlineLead = "Il tuo corpo, oggi.";
  let headlineAccent = "";
  let headlineColor = "var(--series-blue)";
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
  } else {
    headlineLead = buildInsightHeadline(metrics) ?? headlineLead;
  }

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

  // Fixed categorical colors, one per metric, never reassigned by which
  // tiles/tabs happen to be present — identity stays stable across visits.
  const sparkline = (points?: typeof metrics.weight_kg) => (points ?? []).slice(-14).map((p) => p.value);
  const trendSeries = (
    [
      { key: "recovery_score", label: "Recovery", unit: "", color: "var(--series-green)", points: metrics.recovery_score },
      { key: "weight_kg", label: "Peso", unit: "kg", color: "var(--series-blue)", points: metrics.weight_kg },
      { key: "resting_hr", label: "FC a riposo", unit: "bpm", color: "var(--series-red)", points: metrics.resting_hr },
      { key: "hrv_ms", label: "HRV", unit: "ms", color: "var(--series-violet)", points: metrics.hrv_ms },
      { key: "sleep_hours", label: "Sonno", unit: "h", color: "var(--series-aqua)", points: metrics.sleep_hours },
      { key: "steps", label: "Passi", unit: "", color: "var(--series-orange)", points: metrics.steps },
      { key: "body_fat_pct", label: "Massa grassa", unit: "%", color: "var(--series-yellow)", points: metrics.body_fat_pct },
    ] as const
  ).map((s) => ({ ...s, points: (s.points ?? []).map((p) => ({ date: p.recorded_at, value: p.value })) }));

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 lg:px-10 lg:py-10">
      <header className="mb-8">
        <p className="text-xs uppercase tracking-wide text-[var(--foreground-muted)]">
          {new Date().toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })}
        </p>
        <h1 className="mt-1 text-2xl font-semibold leading-snug tracking-tight text-[var(--foreground)] lg:text-3xl">
          {headlineLead} {headlineAccent && <span style={{ color: headlineColor }}>{headlineAccent}</span>}
        </h1>
      </header>

      {!hasAnyData && (
        <Link
          href="/connections"
          className="mb-6 flex items-center gap-3 rounded-xl border border-white/10 bg-black/50 backdrop-blur-2xl backdrop-saturate-150 p-4 text-sm"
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <RecoveryRing
            score={recoveryResult?.score ?? null}
            sparklineValues={recoveryResult?.source === "wearable" ? sparkline(metrics.recovery_score) : undefined}
            deltaVs7d={recoveryResult?.source === "wearable" ? recovery.deltaVs7d : undefined}
            drivers={recoveryResult?.drivers}
            source={recoveryResult?.source}
          />
        </div>

        <div className="flex flex-col gap-6 lg:col-span-7">
          {hasUpcomingRace ? (
            <RaceCountdownCard races={(races ?? []) as RaceRow[]} />
          ) : generalPhase ? (
            <GeneralReadinessCard phase={generalPhase} readiness={readiness} />
          ) : (
            <div className="rounded-xl border border-dashed border-white/15 bg-black/40 backdrop-blur-2xl backdrop-saturate-150 p-4">
              <p className="text-sm text-[var(--foreground-muted)]">
                Nessuna gara in programma — aggiungine una, o collega Strava per vedere qui in che fase ti trovi.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <StatTile label={METRIC_LABELS.weight_kg} value={weight.latest} unit={METRIC_UNITS.weight_kg} delta={weight.deltaVs7d} goodDirection="down" sparklineValues={sparkline(metrics.weight_kg)} color="var(--series-blue)" />
            <StatTile label={METRIC_LABELS.body_fat_pct} value={bodyFat.latest} unit={METRIC_UNITS.body_fat_pct} delta={bodyFat.deltaVs7d} goodDirection="down" sparklineValues={sparkline(metrics.body_fat_pct)} color="var(--series-yellow)" />
            <StatTile label={METRIC_LABELS.resting_hr} value={restingHr.latest} unit={METRIC_UNITS.resting_hr} delta={restingHr.deltaVs7d} goodDirection="down" sparklineValues={sparkline(metrics.resting_hr)} color="var(--series-red)" />
            <StatTile label={METRIC_LABELS.hrv_ms} value={hrv.latest} unit={METRIC_UNITS.hrv_ms} delta={hrv.deltaVs7d} goodDirection="up" sparklineValues={sparkline(metrics.hrv_ms)} color="var(--series-violet)" />
            <StatTile label={METRIC_LABELS.sleep_hours} value={sleep.latest} unit={METRIC_UNITS.sleep_hours} delta={sleep.deltaVs7d} goodDirection="up" sparklineValues={sparkline(metrics.sleep_hours)} color="var(--series-aqua)" />
            <StatTile label={METRIC_LABELS.steps} value={steps.latest} unit={METRIC_UNITS.steps} delta={steps.deltaVs7d} goodDirection="up" sparklineValues={sparkline(metrics.steps)} color="var(--series-orange)" />
          </div>
        </div>

        <div className="lg:col-span-12">
          <MetricsTrendCard series={trendSeries} defaultKey="recovery_score" />
        </div>

        <div className="lg:col-span-12">
          <TrainingHeatmap
            byDay={heatmap.byDay}
            totalHours={heatmap.totalHours}
            totalSessions={heatmap.totalSessions}
            stravaConnected={connectedSet.has("strava")}
          />
        </div>

        <div className="lg:col-span-12">
          <GlassCard>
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
          </GlassCard>
        </div>
      </div>

      <AddRaceSheet currentUserId={user.id} athletes={athletes} />
      <AddMetricSheet />
    </div>
  );
}
