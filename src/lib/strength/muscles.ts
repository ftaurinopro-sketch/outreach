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

// A stylized anatomical silhouette (not medically precise) — organic
// muscle-shaped paths rather than rounded rectangles, each shaded by
// volume. Front and back share the same limb slots (e.g. biceps and
// triceps both sit where the upper arm is) so the two views line up.
export const BODY_REGIONS: BodyRegion[] = [
  {
    key: "shoulders",
    view: "front",
    muscles: ["shoulders"],
    shapes: [
      "M54,52 C40,52 28,62 26,78 C24,92 30,104 42,108 C50,110 56,106 58,98 L58,58 C58,54 56,52 54,52 Z",
      "M146,52 C160,52 172,62 174,78 C176,92 170,104 158,108 C150,110 144,106 142,98 L142,58 C142,54 144,52 146,52 Z",
    ],
  },
  {
    key: "chest",
    view: "front",
    muscles: ["chest"],
    shapes: ["M58,58 C70,48 100,44 100,44 C100,44 130,48 142,58 L146,96 C146,110 128,120 100,122 C72,120 54,110 54,96 Z"],
  },
  {
    key: "biceps",
    view: "front",
    muscles: ["biceps"],
    shapes: [
      "M26,100 C20,116 18,134 20,150 C21,160 26,168 36,168 C44,168 50,160 50,150 L50,108 C50,102 40,98 32,98 C30,98 28,99 26,100 Z",
      "M174,100 C180,116 182,134 180,150 C179,160 174,168 164,168 C156,168 150,160 150,150 L150,108 C150,102 160,98 168,98 C170,98 172,99 174,100 Z",
    ],
  },
  {
    key: "forearms",
    view: "front",
    muscles: ["forearms"],
    shapes: [
      "M20,168 C18,184 18,200 22,214 C24,222 32,226 40,224 C46,222 48,214 48,206 L48,172 C48,168 40,164 32,164 C27,164 22,166 20,168 Z",
      "M180,168 C182,184 182,200 178,214 C176,222 168,226 160,224 C154,222 152,214 152,206 L152,172 C152,168 160,164 168,164 C173,164 178,166 180,168 Z",
    ],
  },
  {
    key: "abdominals",
    view: "front",
    muscles: ["abdominals"],
    shapes: ["M72,118 C72,110 100,106 100,106 C100,106 128,110 128,118 L126,176 C126,184 114,190 100,192 C86,190 74,184 74,176 Z"],
  },
  {
    key: "quadriceps",
    view: "front",
    muscles: ["quadriceps"],
    shapes: [
      "M68,196 C64,196 58,200 56,210 L54,268 C54,276 62,282 72,282 C80,282 86,276 86,268 L86,208 C86,200 78,196 68,196 Z",
      "M132,196 C136,196 142,200 144,210 L146,268 C146,276 138,282 128,282 C120,282 114,276 114,268 L114,208 C114,200 122,196 132,196 Z",
    ],
  },
  {
    key: "front-lower-leg",
    view: "front",
    muscles: ["adductors", "abductors"],
    shapes: [
      "M56,282 C54,282 52,286 52,292 L50,330 C50,338 58,344 68,344 C76,344 82,338 82,330 L82,288 C82,284 76,282 68,282 Z",
      "M144,282 C146,282 148,286 148,292 L150,330 C150,338 142,344 132,344 C124,344 118,338 118,330 L118,288 C118,284 124,282 132,282 Z",
    ],
  },

  {
    key: "traps",
    view: "back",
    muscles: ["traps", "neck"],
    shapes: ["M62,50 Q100,38 138,50 L122,66 Q100,58 78,66 Z"],
  },
  {
    key: "lats",
    view: "back",
    muscles: ["lats", "upper_back"],
    shapes: ["M50,70 C50,60 70,56 100,56 C130,56 150,60 150,70 L146,120 C146,132 124,140 100,140 C76,140 54,132 50,120 Z"],
  },
  {
    key: "triceps",
    view: "back",
    muscles: ["triceps"],
    shapes: [
      "M26,100 C20,116 18,134 20,150 C21,160 26,168 36,168 C44,168 50,160 50,150 L50,108 C50,102 40,98 32,98 C30,98 28,99 26,100 Z",
      "M174,100 C180,116 182,134 180,150 C179,160 174,168 164,168 C156,168 150,160 150,150 L150,108 C150,102 160,98 168,98 C170,98 172,99 174,100 Z",
    ],
  },
  {
    key: "lower_back",
    view: "back",
    muscles: ["lower_back"],
    shapes: ["M66,140 C66,134 100,130 100,130 C100,130 134,134 134,140 L130,168 C130,176 116,182 100,182 C84,182 70,176 70,168 Z"],
  },
  {
    key: "glutes",
    view: "back",
    muscles: ["glutes"],
    shapes: ["M58,182 C58,176 100,172 100,172 C100,172 142,176 142,182 L138,208 C138,218 120,224 100,224 C80,224 62,218 62,208 Z"],
  },
  {
    key: "hamstrings",
    view: "back",
    muscles: ["hamstrings"],
    shapes: [
      "M68,196 C64,196 58,200 56,210 L54,268 C54,276 62,282 72,282 C80,282 86,276 86,268 L86,208 C86,200 78,196 68,196 Z",
      "M132,196 C136,196 142,200 144,210 L146,268 C146,276 138,282 128,282 C120,282 114,276 114,268 L114,208 C114,200 122,196 132,196 Z",
    ],
  },
  {
    key: "calves",
    view: "back",
    muscles: ["calves"],
    shapes: [
      "M56,282 C54,282 52,286 52,292 L50,330 C50,338 58,344 68,344 C76,344 82,338 82,330 L82,288 C82,284 76,282 68,282 Z",
      "M144,282 C146,282 148,286 148,292 L150,330 C150,338 142,344 132,344 C124,344 118,338 118,330 L118,288 C118,284 124,282 132,282 Z",
    ],
  },
];

const DELT_PATHS = [
  "M54,52 C40,52 28,62 26,78 C24,92 30,104 42,108 C50,110 56,106 58,98 L58,58 C58,54 56,52 54,52 Z",
  "M146,52 C160,52 172,62 174,78 C176,92 170,104 158,108 C150,110 144,106 142,98 L142,58 C142,54 144,52 146,52 Z",
];

// Fixed-tone fillers (not tied to any tracked muscle) so the figure reads
// as a whole body rather than disconnected colored blobs: head, neck,
// hands and feet on both views, plus whatever each view doesn't track
// itself (front has no glutes slot to fill with, back has no shoulders).
export const NEUTRAL_SHARED: { key: string; d: string }[] = [
  { key: "head", d: "M100,4 C112,4 118,14 118,24 C118,36 110,44 100,44 C90,44 82,36 82,24 C82,14 88,4 100,4 Z" },
  { key: "neck", d: "M88,40 L112,40 L108,52 L92,52 Z" },
  { key: "hand-l", d: "M21,219 C27,219 33,224 33,234 C33,244 27,249 21,249 C15,249 11,244 11,234 C11,224 15,219 21,219 Z" },
  { key: "hand-r", d: "M179,219 C185,219 189,224 189,234 C189,244 185,249 179,249 C173,249 167,244 167,234 C167,224 173,219 179,219 Z" },
  { key: "foot-l", d: "M64,346 C72,346 82,350 82,357 C82,363 72,366 64,366 C54,366 46,363 46,357 C46,350 54,346 64,346 Z" },
  { key: "foot-r", d: "M136,346 C144,346 154,350 154,357 C154,363 144,366 136,366 C126,366 118,363 118,357 C118,350 126,346 136,346 Z" },
];
export const NEUTRAL_FRONT_ONLY: { key: string; d: string }[] = [
  { key: "hips", d: "M58,192 L142,192 L138,210 C138,210 120,214 100,214 C80,214 62,210 62,210 Z" },
];
export const NEUTRAL_BACK_ONLY: { key: string; d: string }[] = [
  { key: "shoulders-back-l", d: DELT_PATHS[0] },
  { key: "shoulders-back-r", d: DELT_PATHS[1] },
];
