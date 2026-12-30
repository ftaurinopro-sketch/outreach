export type CoachNoteKind = "goal" | "plan" | "note" | "injury";

export type CoachNote = {
  id: string;
  kind: CoachNoteKind;
  text: string;
  created_at: string;
};

export const KIND_LABELS: Record<CoachNoteKind, string> = {
  goal: "Obiettivo",
  plan: "Piano",
  note: "Nota",
  injury: "Infortunio",
};

export const KIND_COLORS: Record<CoachNoteKind, string> = {
  goal: "var(--kind-goal)",
  plan: "var(--kind-plan)",
  note: "var(--kind-note)",
  injury: "var(--kind-injury)",
};
