import type { BodyMetricPoint, MetricType } from "./types";
import { latestAndDelta } from "./queries";

// One narrative line summarizing the most tellable metric, in the
// "Fitness is holding at 54. Form is fresh at -5.8" style — picks the
// first available metric from this priority order rather than showing
// every metric at once.
const PRIORITY: { type: MetricType; label: string; unit: string; goodDirection: "up" | "down" }[] = [
  { type: "recovery_score", label: "Il recovery", unit: "", goodDirection: "up" },
  { type: "hrv_ms", label: "L'HRV", unit: " ms", goodDirection: "up" },
  { type: "resting_hr", label: "La frequenza a riposo", unit: " bpm", goodDirection: "down" },
  { type: "sleep_hours", label: "Il sonno", unit: "h", goodDirection: "up" },
  { type: "strain", label: "Lo strain", unit: "", goodDirection: "up" },
];

export function buildInsightHeadline(metrics: Partial<Record<MetricType, BodyMetricPoint[]>>): string | null {
  for (const metric of PRIORITY) {
    const { latest, deltaVs7d } = latestAndDelta(metrics[metric.type]);
    if (latest === null) continue;

    const rounded = Number.isInteger(latest) ? latest : latest.toFixed(1);
    let sentence = `${metric.label} si mantiene a ${rounded}${metric.unit}.`;

    if (deltaVs7d !== null && Math.abs(deltaVs7d) >= 0.1) {
      const improving = metric.goodDirection === "up" ? deltaVs7d > 0 : deltaVs7d < 0;
      const verb = deltaVs7d > 0 ? "su" : "giù";
      sentence = `${metric.label} è ${verb} di ${Math.abs(deltaVs7d).toFixed(1)}${metric.unit} questa settimana${improving ? ", si cresce." : "."}`;
    }
    return sentence;
  }
  return null;
}
