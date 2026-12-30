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

  // Home, Storico and the weekly volume card all read training_sessions, not
  // strength_sets directly — without this, a Hevy workout never shows up
  // anywhere outside the Forza page.
  const sessionRows = workouts
    .filter((w) => w.exercises.some((ex) => ex.sets.some((s) => s.type === "normal")))
    .map((w) => {
      const durationSeconds =
        w.end_time && w.start_time ? Math.max(0, Math.round((new Date(w.end_time).getTime() - new Date(w.start_time).getTime()) / 1000)) : 0;
      return {
        user_id: user.id,
        source: "hevy" as const,
        external_id: w.id,
        started_at: w.start_time,
        duration_seconds: durationSeconds,
        distance_meters: null,
        activity_type: "strength",
        name: w.title || "Allenamento forza",
      };
    });

  if (sessionRows.length > 0) {
    const { error } = await supabase.from("training_sessions").upsert(sessionRows, { onConflict: "user_id,source,external_id" });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await supabase
    .from("connected_accounts")
    .update({ status: "connected", last_error: null, last_synced_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .eq("provider", "hevy");

  return NextResponse.json({ ok: true, workouts: workouts.length, sets: setRows.length });
}
