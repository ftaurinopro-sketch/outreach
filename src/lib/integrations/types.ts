export type ProgramExerciseInput = {
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  notes: string;
};

export type ProgramDayInput = {
  label: string;
  weekNumber: number;
  dayNumber: number;
  exercises: ProgramExerciseInput[];
};

export type ProgramPushInput = {
  title: string;
  days: ProgramDayInput[];
};

export type PushResult = {
  ok: boolean;
  summary: string;
  skipped?: string[];
};
