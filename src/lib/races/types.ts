export type RaceRow = {
  id: string;
  owner_id: string;
  name: string;
  discipline: string;
  race_date: string;
  goal_time_seconds: number | null;
  best_time_seconds: number | null;
  notes: string;
};

// Race type, not sport in general — covers the distances/formats an
// athlete actually registers for, so the same list drives both the race
// picker and the no-race readiness estimate.
export const DISCIPLINES = [
  "5k",
  "10k",
  "half_marathon",
  "marathon",
  "ultra",
  "hyrox",
  "triathlon_sprint",
  "triathlon_olympic",
  "triathlon_70_3",
  "triathlon_full",
  "altro",
] as const;
export type Discipline = (typeof DISCIPLINES)[number];

export const RACE_TYPE_LABELS: Record<Discipline, string> = {
  "5k": "5 km",
  "10k": "10 km",
  half_marathon: "Mezza maratona",
  marathon: "Maratona",
  ultra: "Ultra trail/running",
  hyrox: "Hyrox",
  triathlon_sprint: "Triathlon sprint",
  triathlon_olympic: "Triathlon olimpico",
  triathlon_70_3: "Mezzo Ironman (70.3)",
  triathlon_full: "Ironman",
  altro: "Altro",
};

export function raceTypeLabel(key: string): string {
  return RACE_TYPE_LABELS[key as Discipline] ?? key;
}

export function formatSecondsAsTime(seconds: number | null): string {
  if (seconds === null) return "—";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
}

export function parseTimeToSeconds(input: string): number | null {
  const parts = input.trim().split(":").map(Number);
  if (parts.some((p) => Number.isNaN(p))) return null;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 1) return parts[0];
  return null;
}

export function daysUntil(dateIso: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateIso);
  target.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - today.getTime()) / 86400000);
}
