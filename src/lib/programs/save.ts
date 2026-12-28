import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProgramDraftInput } from "./schema";

async function insertDays(supabase: SupabaseClient, programId: string, days: ProgramDraftInput["days"]): Promise<void> {
  // Sequential, not batched: each exercise insert needs its day's freshly
  // created id. Program sizes here are small (a handful of days), so the
  // round-trip cost doesn't matter.
  for (let i = 0; i < days.length; i++) {
    const day = days[i];
    const { data: dayRow, error } = await supabase
      .from("program_days")
      .insert({
        program_id: programId,
        week_number: day.weekNumber,
        day_number: day.dayNumber,
        label: day.label || null,
        order_index: i,
      })
      .select("id")
      .single();
    if (error || !dayRow) throw new Error(error?.message ?? "Errore nel salvataggio dei giorni");

    if (day.exercises.length > 0) {
      const { error: exError } = await supabase.from("program_exercises").insert(
        day.exercises.map((ex, j) => ({
          day_id: dayRow.id,
          name: ex.name,
          sets: ex.sets,
          reps: ex.reps || null,
          rest_seconds: ex.restSeconds,
          notes: ex.notes || null,
          order_index: j,
        }))
      );
      if (exError) throw new Error(exError.message);
    }
  }
}

export async function createProgram(
  supabase: SupabaseClient,
  callerId: string,
  isSuperadmin: boolean,
  draft: ProgramDraftInput
): Promise<string> {
  const ownerId = isSuperadmin && draft.ownerId ? draft.ownerId : callerId;

  const { data: program, error } = await supabase
    .from("programs")
    .insert({
      owner_id: ownerId,
      created_by: callerId,
      title: draft.title,
      description: draft.description || null,
      source: draft.source,
    })
    .select("id")
    .single();
  if (error || !program) throw new Error(error?.message ?? "Errore nella creazione del programma");

  await insertDays(supabase, program.id, draft.days);
  return program.id;
}

export async function updateProgram(supabase: SupabaseClient, programId: string, draft: ProgramDraftInput): Promise<void> {
  const { error } = await supabase
    .from("programs")
    .update({ title: draft.title, description: draft.description || null, updated_at: new Date().toISOString() })
    .eq("id", programId);
  if (error) throw new Error(error.message);

  const { error: deleteError } = await supabase.from("program_days").delete().eq("program_id", programId);
  if (deleteError) throw new Error(deleteError.message);

  await insertDays(supabase, programId, draft.days);
}
