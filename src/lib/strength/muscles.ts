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
  shapes: { x: number; y: number; w: number; h: number; rx: number }[];
};

// Shared viewBox for both views — see MuscleBodyMap.tsx.
export const BODY_VIEWBOX_W = 160;
export const BODY_VIEWBOX_H = 340;

// A simplified schematic, not anatomy — a mosaic of body segments sized
// and positioned to tile into a believable standing figure, each shaded
// by volume. Front and back share the same limb slots (e.g. biceps and
// triceps both sit where the upper arm is) so the two views line up.
export const BODY_REGIONS: BodyRegion[] = [
  { key: "shoulders", view: "front", muscles: ["shoulders"], shapes: [{ x: 20, y: 46, w: 28, h: 24, rx: 12 }, { x: 112, y: 46, w: 28, h: 24, rx: 12 }] },
  { key: "chest", view: "front", muscles: ["chest"], shapes: [{ x: 44, y: 50, w: 72, h: 32, rx: 13 }] },
  { key: "biceps", view: "front", muscles: ["biceps"], shapes: [{ x: 13, y: 68, w: 21, h: 46, rx: 10 }, { x: 126, y: 68, w: 21, h: 46, rx: 10 }] },
  { key: "forearms", view: "front", muscles: ["forearms"], shapes: [{ x: 11, y: 117, w: 19, h: 46, rx: 9 }, { x: 130, y: 117, w: 19, h: 46, rx: 9 }] },
  { key: "abdominals", view: "front", muscles: ["abdominals"], shapes: [
    { x: 55, y: 86, w: 22, h: 18, rx: 6 }, { x: 83, y: 86, w: 22, h: 18, rx: 6 },
    { x: 55, y: 107, w: 22, h: 18, rx: 6 }, { x: 83, y: 107, w: 22, h: 18, rx: 6 },
    { x: 55, y: 128, w: 22, h: 18, rx: 6 }, { x: 83, y: 128, w: 22, h: 18, rx: 6 },
  ] },
  { key: "quadriceps", view: "front", muscles: ["quadriceps"], shapes: [{ x: 45, y: 172, w: 27, h: 72, rx: 13 }, { x: 88, y: 172, w: 27, h: 72, rx: 13 }] },
  { key: "front-lower-leg", view: "front", muscles: ["adductors", "abductors"], shapes: [{ x: 47, y: 248, w: 23, h: 58, rx: 11 }, { x: 90, y: 248, w: 23, h: 58, rx: 11 }] },

  { key: "traps", view: "back", muscles: ["traps", "neck"], shapes: [{ x: 58, y: 44, w: 44, h: 20, rx: 9 }] },
  { key: "lats", view: "back", muscles: ["lats", "upper_back"], shapes: [{ x: 40, y: 64, w: 80, h: 46, rx: 16 }] },
  { key: "triceps", view: "back", muscles: ["triceps"], shapes: [{ x: 13, y: 68, w: 21, h: 46, rx: 10 }, { x: 126, y: 68, w: 21, h: 46, rx: 10 }] },
  { key: "lower_back", view: "back", muscles: ["lower_back"], shapes: [{ x: 54, y: 110, w: 52, h: 26, rx: 11 }] },
  { key: "glutes", view: "back", muscles: ["glutes"], shapes: [{ x: 46, y: 150, w: 68, h: 24, rx: 12 }] },
  { key: "hamstrings", view: "back", muscles: ["hamstrings"], shapes: [{ x: 45, y: 174, w: 27, h: 72, rx: 13 }, { x: 88, y: 174, w: 27, h: 72, rx: 13 }] },
  { key: "calves", view: "back", muscles: ["calves"], shapes: [{ x: 47, y: 250, w: 23, h: 56, rx: 11 }, { x: 90, y: 250, w: 23, h: 56, rx: 11 }] },
];

// Fixed-tone fillers (not tied to any tracked muscle) so the figure reads
// as a whole body rather than disconnected colored blobs: head, neck,
// hands and feet on both views, plus whatever each view doesn't track
// itself (front has no glutes slot to fill with, back has no shoulders).
export const NEUTRAL_SHARED = [
  { key: "head", x: 65, y: 3, w: 30, h: 34, rx: 15 },
  { key: "neck", x: 70, y: 34, w: 20, h: 14, rx: 6 },
  { key: "hand-l", x: 13, y: 167, w: 15, h: 22, rx: 7.5 },
  { key: "hand-r", x: 132, y: 167, w: 15, h: 22, rx: 7.5 },
  { key: "foot-l", x: 42, y: 312, w: 28, h: 16, rx: 8 },
  { key: "foot-r", x: 90, y: 312, w: 28, h: 16, rx: 8 },
];
export const NEUTRAL_FRONT_ONLY = [{ key: "waist", x: 50, y: 150, w: 60, h: 20, rx: 10 }];
export const NEUTRAL_BACK_ONLY = [{ key: "shoulders-back", x: 20, y: 46, w: 28, h: 24, rx: 12 }, { key: "shoulders-back-r", x: 112, y: 46, w: 28, h: 24, rx: 12 }];
