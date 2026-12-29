import { NextResponse } from "next/server";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { getValidHevyAccessToken, fetchAllExerciseTemplatesWithMuscleGroups, fetchRecentWorkouts } from "@/lib/integrations/hevy";

const SYNC_DAYS = 90;

export async function POST() {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const token = await getValidHevyAccessToken(supabase, user.id);
  if (!token) {
    return NextResponse.json({ error: "Hevy non collegato" }, { status: 400 });
  }

  const templates = await fetchAllExerciseTemplatesWithMuscleGroups(token);
  if (templates.length > 0) {
    const rows = templates.map((t) => ({
      id: t.id,
      title: t.title,
      primary_muscle_group: t.primary_muscle_group,
      secondary_muscle_groups: t.secondary_muscle_groups,
      equipment: t.equipment,
      updated_at: new Date().toISOString(),
    }));
    await supabase.from("hevy_exercise_templates").upsert(rows, { onConflict: "id" });
  }

  const since = new Date();
  since.setDate(since.getDate() - SYNC_DAYS);
  const workouts = await fetchRecentWorkouts(token, since.toISOString());

  const setRows = workouts.flatMap((w) =>
    w.exercises.flatMap((ex) =>
      ex.sets
        .filter((s) => s.type === "normal")
        .map((s) => ({
          user_id: user.id,
          workout_id: w.id,
          performed_at: w.start_time,
          exercise_template_id: ex.exercise_template_id,
          exercise_title: ex.title,
          set_index: s.index,
          weight_kg: s.weight_kg,
          reps: s.reps,
        }))
    )
  );

  if (setRows.length > 0) {
    const { error } = await supabase
      .from("strength_sets")
      .upsert(setRows, { onConflict: "user_id,workout_id,exercise_template_id,set_index" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await supabase
    .from("connected_accounts")
    .update({ status: "connected", last_error: null, last_synced_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .eq("provider", "hevy");

  return NextResponse.json({ ok: true, workouts: workouts.length, sets: setRows.length });
}
