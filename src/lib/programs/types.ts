export type ExerciseDraft = {
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  notes: string;
};

export type DayDraft = {
  weekNumber: number;
  dayNumber: number;
  label: string;
  exercises: ExerciseDraft[];
};

export type ProgramDraft = {
  title: string;
  description: string;
  days: DayDraft[];
};

export function emptyExercise(): ExerciseDraft {
  return { name: "", sets: 3, reps: "8-12", restSeconds: 90, notes: "" };
}

export function emptyDay(weekNumber: number, dayNumber: number): DayDraft {
  return { weekNumber, dayNumber, label: "", exercises: [emptyExercise()] };
}

export function emptyProgram(): ProgramDraft {
  return { title: "", description: "", days: [emptyDay(1, 1)] };
}
