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

// A simplified schematic, not anatomy — just enough shape to read as
// "front" and "back" with named regions, each shaded by volume.
export const BODY_REGIONS: BodyRegion[] = [
  { key: "shoulders", view: "front", muscles: ["shoulders"], shapes: [{ x: 18, y: 28, w: 26, h: 20, rx: 10 }, { x: 96, y: 28, w: 26, h: 20, rx: 10 }] },
  { key: "chest", view: "front", muscles: ["chest"], shapes: [{ x: 42, y: 34, w: 56, h: 34, rx: 10 }] },
  { key: "biceps", view: "front", muscles: ["biceps"], shapes: [{ x: 14, y: 50, w: 18, h: 40, rx: 8 }, { x: 108, y: 50, w: 18, h: 40, rx: 8 }] },
  { key: "forearms", view: "front", muscles: ["forearms"], shapes: [{ x: 12, y: 92, w: 16, h: 36, rx: 7 }, { x: 112, y: 92, w: 16, h: 36, rx: 7 }] },
  { key: "abdominals", view: "front", muscles: ["abdominals"], shapes: [{ x: 48, y: 70, w: 44, h: 36, rx: 8 }] },
  { key: "quadriceps", view: "front", muscles: ["quadriceps"], shapes: [{ x: 38, y: 110, w: 24, h: 56, rx: 9 }, { x: 78, y: 110, w: 24, h: 56, rx: 9 }] },
  { key: "front-lower-leg", view: "front", muscles: ["adductors", "abductors"], shapes: [{ x: 40, y: 168, w: 20, h: 48, rx: 8 }, { x: 80, y: 168, w: 20, h: 48, rx: 8 }] },

  { key: "traps", view: "back", muscles: ["traps", "neck"], shapes: [{ x: 48, y: 22, w: 44, h: 18, rx: 7 }] },
  { key: "lats", view: "back", muscles: ["lats", "upper_back"], shapes: [{ x: 38, y: 42, w: 64, h: 36, rx: 10 }] },
  { key: "triceps", view: "back", muscles: ["triceps"], shapes: [{ x: 14, y: 50, w: 18, h: 40, rx: 8 }, { x: 108, y: 50, w: 18, h: 40, rx: 8 }] },
  { key: "lower_back", view: "back", muscles: ["lower_back"], shapes: [{ x: 48, y: 80, w: 44, h: 24, rx: 8 }] },
  { key: "glutes", view: "back", muscles: ["glutes"], shapes: [{ x: 42, y: 106, w: 56, h: 26, rx: 10 }] },
  { key: "hamstrings", view: "back", muscles: ["hamstrings"], shapes: [{ x: 38, y: 134, w: 24, h: 48, rx: 9 }, { x: 78, y: 134, w: 24, h: 48, rx: 9 }] },
  { key: "calves", view: "back", muscles: ["calves"], shapes: [{ x: 40, y: 184, w: 20, h: 40, rx: 8 }, { x: 80, y: 184, w: 20, h: 40, rx: 8 }] },
];
