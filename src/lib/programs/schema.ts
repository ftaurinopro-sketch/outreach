import { z } from "zod";

export const exerciseSchema = z.object({
  name: z.string().min(1),
  sets: z.number().min(0).max(50),
  reps: z.string().max(40),
  restSeconds: z.number().min(0).max(3600),
  notes: z.string().max(500),
});

export const daySchema = z.object({
  weekNumber: z.number().int().min(1).max(52),
  dayNumber: z.number().int().min(1).max(14),
  label: z.string().max(80),
  exercises: z.array(exerciseSchema).max(40),
});

export const programDraftSchema = z.object({
  title: z.string().min(1).max(120),
  description: z.string().max(2000),
  source: z.enum(["manual", "pdf"]).default("manual"),
  ownerId: z.string().uuid().optional(),
  days: z.array(daySchema).min(1).max(60),
});

export type ProgramDraftInput = z.infer<typeof programDraftSchema>;
