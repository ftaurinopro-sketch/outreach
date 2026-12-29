// training_sessions.activity_type is a raw passthrough from each provider
// (Strava's sport_type, Garmin's own activity type strings) — free text,
// not a fixed enum. Bucketed here into a small fixed set so every chart
// that breaks training down "by sport" uses the same categories and the
// same color for a given sport, everywhere in the app.
export type Sport = "run" | "bike" | "swim" | "strength" | "other";

export const SPORT_LABELS: Record<Sport, string> = {
  run: "Corsa",
  bike: "Bici",
  swim: "Nuoto",
  strength: "Forza",
  other: "Altro",
};

export const SPORT_COLORS: Record<Sport, string> = {
  run: "var(--series-aqua)",
  bike: "var(--series-orange)",
  swim: "var(--series-blue)",
  strength: "var(--series-violet)",
  other: "var(--foreground-muted)",
};

export const SPORT_ORDER: Sport[] = ["run", "bike", "swim", "strength", "other"];

export function normalizeSport(activityType: string): Sport {
  const t = activityType.toLowerCase();
  if (t.includes("run")) return "run";
  if (t.includes("ride") || t.includes("bike") || t.includes("cycl")) return "bike";
  if (t.includes("swim")) return "swim";
  if (t.includes("weight") || t.includes("strength") || t.includes("workout") || t.includes("traditional")) return "strength";
  return "other";
}
