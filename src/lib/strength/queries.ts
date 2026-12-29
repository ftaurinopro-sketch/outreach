import type { SupabaseClient } from "@supabase/supabase-js";

export type SetRow = {
  performed_at: string;
  exercise_template_id: string;
  exercise_title: string;
  weight_kg: number | null;
  reps: number | null;
};

export type TemplateRow = { id: string; primary_muscle_group: string | null };

async function getSetsSince(supabase: SupabaseClient, userId: string, days: number): Promise<SetRow[]> {
  const since = new Date();
  since.setDate(since.getDate() - days);
  const { data } = await supabase
    .from("strength_sets")
    .select("performed_at, exercise_template_id, exercise_title, weight_kg, reps")
    .eq("user_id", userId)
    .gte("performed_at", since.toISOString())
    .order("performed_at", { ascending: true });
  return data ?? [];
}

export type MuscleGroupVolume = { muscleGroup: string; hardSets: number };

// "Hard set": a logged set with both a weight and reps > 0 — a bodyweight
// or duration-only entry (weight_kg null) doesn't load that muscle the
// same way and would skew the body-map read, so it's left out here.
export async function getMuscleGroupVolumes(supabase: SupabaseClient, userId: string, days = 28): Promise<MuscleGroupVolume[]> {
  const sets = await getSetsSince(supabase, userId, days);
  const hardSets = sets.filter((s) => s.weight_kg != null && s.weight_kg > 0 && s.reps != null && s.reps > 0);
  if (hardSets.length === 0) return [];

  const templateIds = [...new Set(hardSets.map((s) => s.exercise_template_id))];
  const { data: templates } = await supabase
    .from("hevy_exercise_templates")
    .select("id, primary_muscle_group")
    .in("id", templateIds);
  const muscleById = new Map((templates ?? []).map((t: TemplateRow) => [t.id, t.primary_muscle_group]));

  const counts = new Map<string, number>();
  for (const s of hardSets) {
    const muscle = muscleById.get(s.exercise_template_id);
    if (!muscle) continue;
    counts.set(muscle, (counts.get(muscle) ?? 0) + 1);
  }
  return [...counts.entries()].map(([muscleGroup, hardSets]) => ({ muscleGroup, hardSets })).sort((a, b) => b.hardSets - a.hardSets);
}

export type LiftPoint = { date: string; value: number };
export type LiftTrend = { exerciseTitle: string; points: LiftPoint[] };

function estimatedOneRm(weightKg: number, reps: number): number {
  // Epley formula — standard, simple, and good enough for a trend line
  // (not a load-bearing number anyone should actually attempt).
  return weightKg * (1 + reps / 30);
}

// The lifts someone has actually logged the most in the window, not a
// fixed "main lifts" list — whatever this person trains most is what they
// want to see trending.
export async function getTopLiftTrends(supabase: SupabaseClient, userId: string, days = 180, topN = 4): Promise<LiftTrend[]> {
  const sets = await getSetsSince(supabase, userId, days);
  const weighted = sets.filter((s) => s.weight_kg != null && s.weight_kg > 0 && s.reps != null && s.reps > 0);

  const countByExercise = new Map<string, number>();
  for (const s of weighted) countByExercise.set(s.exercise_title, (countByExercise.get(s.exercise_title) ?? 0) + 1);
  const topExercises = [...countByExercise.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN)
    .map(([title]) => title);

  return topExercises.map((exerciseTitle) => {
    const byDate = new Map<string, number>();
    for (const s of weighted) {
      if (s.exercise_title !== exerciseTitle) continue;
      const day = s.performed_at.slice(0, 10);
      const oneRm = estimatedOneRm(s.weight_kg!, s.reps!);
      byDate.set(day, Math.max(byDate.get(day) ?? 0, oneRm));
    }
    const points = [...byDate.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([date, value]) => ({ date, value: Math.round(value) }));
    return { exerciseTitle, points };
  });
}

export type WeekVolume = { weekLabel: string; volumeKg: number };

export async function getWeeklyVolume(supabase: SupabaseClient, userId: string, weeks = 8): Promise<WeekVolume[]> {
  const sets = await getSetsSince(supabase, userId, weeks * 7);
  const weighted = sets.filter((s) => s.weight_kg != null && s.reps != null);

  const byWeekStart = new Map<string, number>();
  for (const s of weighted) {
    const d = new Date(s.performed_at);
    const dow = (d.getUTCDay() + 6) % 7; // Monday = 0
    const monday = new Date(d);
    monday.setUTCDate(d.getUTCDate() - dow);
    const key = monday.toISOString().slice(0, 10);
    byWeekStart.set(key, (byWeekStart.get(key) ?? 0) + s.weight_kg! * s.reps!);
  }

  return [...byWeekStart.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([weekStart, volumeKg]) => ({
      weekLabel: new Date(weekStart).toLocaleDateString("it-IT", { day: "2-digit", month: "short" }),
      volumeKg: Math.round(volumeKg),
    }));
}
