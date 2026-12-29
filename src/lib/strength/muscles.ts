// Hevy's own exercise_templates give primary_muscle_group as free text —
// labeled here for the ones seen in practice, with a generic fallback for
// any other value so a new/unmapped one never breaks the UI, just shows
// its own name instead of a translated one.
export const MUSCLE_LABELS: Record<string, string> = {
  abdominals: "Addominali",
  abductors: "Abduttori",
  adductors: "Adduttori",
  biceps: "Bicipiti",
  calves: "Polpacci",
  cardio: "Cardio",
  chest: "Petto",
  forearms: "Avambracci",
  full_body: "Corpo intero",
  glutes: "Glutei",
  hamstrings: "Femorali",
  lats: "Dorsali",
  lower_back: "Lombari",
  neck: "Collo",
  quadriceps: "Quadricipiti",
  shoulders: "Spalle",
  traps: "Trapezi",
  triceps: "Tricipiti",
  upper_back: "Dorso alto",
  other: "Altro",
};

export function muscleLabel(muscle: string): string {
  return MUSCLE_LABELS[muscle] ?? muscle.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

export type BodyRegion = {
  key: string;
  view: "front" | "back";
  muscles: string[];
  /** SVG path `d` strings — one per side for bilateral regions, one for centered ones. */
  shapes: string[];
};

// Shared viewBox for both views — see MuscleBodyMap.tsx.
export const BODY_VIEWBOX_W = 200;
export const BODY_VIEWBOX_H = 370;

// A smooth oval approximated with 4 cubic beziers — anatomical regions are
// built from these, generously overlapping their neighbors, so the figure
// reads as one continuous body rather than disconnected blobs.
const K = 0.5522847498;
function ellipse(cx: number, cy: number, rx: number, ry: number): string {
  return [
    `M${cx - rx},${cy}`,
    `C${cx - rx},${cy - K * ry} ${cx - K * rx},${cy - ry} ${cx},${cy - ry}`,
    `C${cx + K * rx},${cy - ry} ${cx + rx},${cy - K * ry} ${cx + rx},${cy}`,
    `C${cx + rx},${cy + K * ry} ${cx + K * rx},${cy + ry} ${cx},${cy + ry}`,
    `C${cx - K * rx},${cy + ry} ${cx - rx},${cy + K * ry} ${cx - rx},${cy}`,
    "Z",
  ].join(" ");
}

// Mirrors a left-side x coordinate so bilateral regions stay symmetric
// around the centerline (x=100) without hand-duplicating every number.
const L = 100;
function pair(cy: number, rx: number, ry: number, cxLeft: number): string[] {
  return [ellipse(cxLeft, cy, rx, ry), ellipse(2 * L - cxLeft, cy, rx, ry)];
}

export const BODY_REGIONS: BodyRegion[] = [
  { key: "shoulders", view: "front", muscles: ["shoulders"], shapes: pair(54, 20, 22, 62) },
  { key: "chest", view: "front", muscles: ["chest"], shapes: [ellipse(100, 80, 36, 26)] },
  { key: "biceps", view: "front", muscles: ["biceps"], shapes: pair(108, 16, 32, 38) },
  { key: "forearms", view: "front", muscles: ["forearms"], shapes: pair(172, 13, 34, 34) },
  { key: "abdominals", view: "front", muscles: ["abdominals"], shapes: [ellipse(100, 145, 24, 42)] },
  { key: "quadriceps", view: "front", muscles: ["quadriceps"], shapes: pair(240, 25, 50, 72) },
  { key: "front-lower-leg", view: "front", muscles: ["adductors", "abductors"], shapes: pair(300, 19, 28, 72) },

  { key: "traps", view: "back", muscles: ["traps", "neck"], shapes: [ellipse(100, 58, 28, 18)] },
  { key: "lats", view: "back", muscles: ["lats", "upper_back"], shapes: [ellipse(100, 102, 42, 38)] },
  { key: "triceps", view: "back", muscles: ["triceps"], shapes: pair(108, 17, 32, 38) },
  { key: "forearms-back", view: "back", muscles: ["forearms"], shapes: pair(172, 13, 34, 34) },
  { key: "lower_back", view: "back", muscles: ["lower_back"], shapes: [ellipse(100, 160, 24, 22)] },
  { key: "glutes", view: "back", muscles: ["glutes"], shapes: [ellipse(100, 200, 34, 24)] },
  { key: "hamstrings", view: "back", muscles: ["hamstrings"], shapes: pair(248, 24, 48, 72) },
  { key: "calves", view: "back", muscles: ["calves"], shapes: pair(305, 18, 30, 72) },
];

// Fixed-tone fillers (not tied to any tracked muscle) so the figure reads
// as a whole connected body, not a set of floating colored blobs: head,
// neck, hands and feet on both views, plus whatever each view doesn't
// track itself (front has no deltoid data on the back view's shoulder
// caps; back has no separate hip filler since glutes cover that span).
export const NEUTRAL_SHARED: { key: string; d: string }[] = [
  { key: "head", d: ellipse(100, 18, 15, 17) },
  { key: "neck", d: ellipse(100, 38, 13, 10) },
  { key: "hand-l", d: ellipse(31, 212, 10, 14) },
  { key: "hand-r", d: ellipse(169, 212, 10, 14) },
  { key: "foot-l", d: ellipse(66, 352, 16, 13) },
  { key: "foot-r", d: ellipse(134, 352, 16, 13) },
];
export const NEUTRAL_FRONT_ONLY: { key: string; d: string }[] = [
  { key: "hips", d: ellipse(100, 195, 38, 20) },
];
export const NEUTRAL_BACK_ONLY: { key: string; d: string }[] = [
  { key: "shoulders-back-l", d: ellipse(62, 54, 20, 22) },
  { key: "shoulders-back-r", d: ellipse(138, 54, 20, 22) },
];
