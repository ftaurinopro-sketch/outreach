// Auto-computed periodization phases, counting back from race day — no
// per-race input needed. A generic 16-week block (Base 8w, Build 4w,
// Peak 2w, Taper 2w), the standard shape for a marathon-style buildup;
// simplified on purpose rather than letting the user tag their own phase
// boundaries, since nothing in the app tracks actual training blocks yet.
export const PHASES = [
  { key: "base", label: "Base", days: 56, opacity: 0.35 },
  { key: "build", label: "Build", days: 28, opacity: 0.55 },
  { key: "peak", label: "Peak", days: 14, opacity: 0.8 },
  { key: "taper", label: "Taper", days: 14, opacity: 1 },
] as const;

export const TOTAL_WINDOW_DAYS = PHASES.reduce((sum, p) => sum + p.days, 0); // 112

export type PhaseKey = (typeof PHASES)[number]["key"];

export function currentPhase(daysUntilRace: number): (typeof PHASES)[number] {
  const remaining = Math.max(daysUntilRace, 0);
  // Walk from Taper backwards: the phase whose day-range contains daysUntilRace.
  let cursor = 0;
  for (let i = PHASES.length - 1; i >= 0; i--) {
    cursor += PHASES[i].days;
    if (remaining < cursor) return PHASES[i];
  }
  return PHASES[0];
}

// 0 (race day) to 1 (start of the Base phase, 112+ days out) — where
// "today" sits along the timeline bar, clamped so a far-off race just
// shows an empty bar rather than a marker off the left edge.
export function timelinePosition(daysUntilRace: number): number {
  const clamped = Math.min(Math.max(daysUntilRace, 0), TOTAL_WINDOW_DAYS);
  return (TOTAL_WINDOW_DAYS - clamped) / TOTAL_WINDOW_DAYS;
}
