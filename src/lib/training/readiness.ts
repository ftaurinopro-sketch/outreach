import type { Discipline } from "@/lib/races/types";
import { RACE_TYPE_LABELS } from "@/lib/races/types";
import type { TrainingCategory, WeeklyVolumeTrend } from "./queries";

// Rough rule-of-thumb readiness, not a performance test: a weekly-hours
// threshold per race type, read against the athlete's own recent average.
// Shown only when there's no race goal set, so there's still something
// useful on Home — never shown as more precise than it is.
const READINESS_THRESHOLDS: Partial<Record<Discipline, number>> = {
  "5k": 2,
  "10k": 3,
  half_marathon: 4,
  marathon: 6,
  ultra: 8,
  hyrox: 4,
  triathlon_sprint: 4,
  triathlon_olympic: 6,
  triathlon_70_3: 8,
  triathlon_full: 10,
};

// Which training counts toward each race type — a runner's taper and a
// Hyrox athlete's gym volume aren't interchangeable, so the threshold above
// is read against only the categories that actually feed that race.
const DISCIPLINE_CATEGORIES: Partial<Record<Discipline, TrainingCategory[]>> = {
  "5k": ["running"],
  "10k": ["running"],
  half_marathon: ["running"],
  marathon: ["running"],
  ultra: ["running"],
  hyrox: ["running", "strength"],
  triathlon_sprint: ["running", "cycling", "swimming"],
  triathlon_olympic: ["running", "cycling", "swimming"],
  triathlon_70_3: ["running", "cycling", "swimming"],
  triathlon_full: ["running", "cycling", "swimming"],
};

export type ReadinessStatus = "pronto" | "quasi" | "base";

// Only returns a race type when there's at least some relevant training
// behind it — e.g. with strength-only data, running races and triathlon are
// left out entirely rather than showing a readiness guess with no basis.
export function buildReadinessList(categoryHours: Record<TrainingCategory, number>): { key: Discipline; label: string; status: ReadinessStatus }[] {
  return (Object.entries(READINESS_THRESHOLDS) as [Discipline, number][])
    .map(([key, threshold]) => {
      const categories = DISCIPLINE_CATEGORIES[key] ?? [];
      const relevantHours = categories.reduce((sum, c) => sum + categoryHours[c], 0);
      if (relevantHours === 0) return null;
      const status: ReadinessStatus = relevantHours >= threshold ? "pronto" : relevantHours >= threshold * 0.7 ? "quasi" : "base";
      return { key, label: RACE_TYPE_LABELS[key], status };
    })
    .filter((r): r is { key: Discipline; label: string; status: ReadinessStatus } => r !== null);
}

export function buildGeneralPhase(trend: WeeklyVolumeTrend): { label: string; description: string } | null {
  if (!trend.hasAnyData) return null;
  const { avgWeeklyHoursLast4: last4, avgWeeklyHoursPrev4: prev4 } = trend;

  if (prev4 === 0 || last4 >= prev4 * 1.15) {
    return { label: "Costruzione", description: `${last4}h/sett. di media, in crescita rispetto alle 4 settimane precedenti.` };
  }
  if (last4 <= prev4 * 0.75) {
    return { label: "Recupero", description: `${last4}h/sett. di media, in calo rispetto alle 4 settimane precedenti — probabile scarico.` };
  }
  return { label: "Mantenimento", description: `${last4}h/sett. di media, stabile rispetto alle 4 settimane precedenti.` };
}
