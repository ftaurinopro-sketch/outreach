import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProgramDraft } from "./types";

// Shared by the edit page (needs the full draft) and the push-to-provider
// route (needs the same shape, title + days + exercises).
export async function loadProgramDraft(supabase: SupabaseClient, programId: string): Promise<ProgramDraft | null> {
  const { data: program } = await supabase
    .from("programs")
    .select("title, description")
    .eq("id", programId)
    .maybeSingle();
  if (!program) return null;

  const { data: days } = await supabase
    .from("program_days")
    .select("id, week_number, day_number, label, order_index")
    .eq("program_id", programId)
    .order("order_index", { ascending: true });

  const dayIds = (days ?? []).map((d) => d.id);
  const { data: exercises } = dayIds.length
    ? await supabase
        .from("program_exercises")
        .select("day_id, name, sets, reps, rest_seconds, notes, order_index")
        .in("day_id", dayIds)
        .order("order_index", { ascending: true })
    : { data: [] };

  return {
    title: program.title,
    description: program.description ?? "",
    days: (days ?? []).map((d) => ({
      weekNumber: d.week_number,
      dayNumber: d.day_number,
      label: d.label ?? "",
      exercises: (exercises ?? [])
        .filter((e) => e.day_id === d.id)
        .map((e) => ({
          name: e.name,
          sets: e.sets ?? 0,
          reps: e.reps ?? "",
          restSeconds: e.rest_seconds ?? 0,
          notes: e.notes ?? "",
        })),
    })),
  };
}
