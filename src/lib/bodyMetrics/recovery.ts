import type { BodyMetricPoint, MetricType } from "./types";

// Readiness has to mean something even for someone with no wearable at all —
// a manually-logged HRV/resting-HR/sleep reading is just as real a signal,
// it's just not pre-packaged into a single number by a device. So when no
// wearable reports recovery_score directly, we compute one from whatever
// physiological signals the user actually has, against their own rolling
// baseline (never a fixed "normal" — everyone's HRV lives on a different
// scale). A wearable's own score is still preferred when present: it already
// accounts for things (strain, illness flags) we can't see from raw metrics.
export type RecoveryDriver = { label: string; direction: "up" | "down" | "flat"; detail: string };
export type RecoveryResult = { score: number; source: "wearable" | "computed"; drivers: RecoveryDriver[] };

function baselineAndLatest(points: BodyMetricPoint[] | undefined): { latest: number; baseline: number } | null {
  if (!points || points.length < 4) return null;
  const latest = points[points.length - 1].value;
  const history = points.slice(0, -1); // everything but today's reading, as the personal baseline
  if (history.length < 3) return null;
  const baseline = history.reduce((sum, p) => sum + p.value, 0) / history.length;
  if (baseline === 0) return null;
  return { latest, baseline };
}

// Maps "today vs. my own baseline" to a 0-100 component centered on 50.
// sensitivity controls how many points a 1% deviation is worth — HRV swings
// several percent day to day normally, resting HR barely moves, so each
// metric needs its own scale rather than one generic z-score.
function componentScore(latest: number, baseline: number, sensitivity: number, goodDirection: "up" | "down"): number {
  const pctChange = (latest - baseline) / baseline;
  const signed = goodDirection === "up" ? pctChange : -pctChange;
  return Math.min(100, Math.max(0, 50 + signed * sensitivity * 100));
}

export function computeRecoveryScore(metrics: Partial<Record<MetricType, BodyMetricPoint[]>>): RecoveryResult | null {
  const reported = metrics.recovery_score;
  if (reported && reported.length > 0) {
    return { score: reported[reported.length - 1].value, source: "wearable", drivers: [] };
  }

  const signals: { weight: number; score: number; driver: RecoveryDriver }[] = [];

  const hrv = baselineAndLatest(metrics.hrv_ms);
  if (hrv) {
    signals.push({
      weight: 0.4,
      score: componentScore(hrv.latest, hrv.baseline, 2, "up"),
      driver: { label: "HRV", direction: hrv.latest > hrv.baseline ? "up" : "down", detail: hrv.latest > hrv.baseline ? "sopra la tua media" : "sotto la tua media" },
    });
  }

  const rhr = baselineAndLatest(metrics.resting_hr);
  if (rhr) {
    signals.push({
      weight: 0.35,
      score: componentScore(rhr.latest, rhr.baseline, 3, "down"),
      driver: { label: "FC a riposo", direction: rhr.latest < rhr.baseline ? "up" : "down", detail: rhr.latest < rhr.baseline ? "sotto la tua media" : "sopra la tua media" },
    });
  }

  const sleep = baselineAndLatest(metrics.sleep_hours);
  if (sleep) {
    signals.push({
      weight: 0.25,
      score: componentScore(sleep.latest, sleep.baseline, 1.5, "up"),
      driver: { label: "Sonno", direction: sleep.latest > sleep.baseline ? "up" : "down", detail: sleep.latest > sleep.baseline ? "sopra la tua media" : "sotto la tua media" },
    });
  }

  if (signals.length === 0) return null;

  const totalWeight = signals.reduce((sum, s) => sum + s.weight, 0);
  const score = Math.round(signals.reduce((sum, s) => sum + s.score * s.weight, 0) / totalWeight);
  const drivers = signals.sort((a, b) => Math.abs(b.score - 50) - Math.abs(a.score - 50)).map((s) => s.driver);

  return { score, source: "computed", drivers };
}
