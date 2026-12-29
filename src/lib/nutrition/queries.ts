import type { SupabaseClient } from "@supabase/supabase-js";
import type { NutritionLog, NutritionTarget } from "./types";

export async function getNutritionTarget(supabase: SupabaseClient, userId: string): Promise<NutritionTarget | null> {
  const { data } = await supabase
    .from("nutrition_targets")
    .select("calories, protein_g, carbs_g, fat_g")
    .eq("user_id", userId)
    .maybeSingle();
  return data ?? null;
}

export async function getLogsSince(supabase: SupabaseClient, userId: string, days: number): Promise<NutritionLog[]> {
  const since = new Date();
  since.setDate(since.getDate() - days);
  const { data } = await supabase
    .from("nutrition_logs")
    .select("id, logged_at, label, calories, protein_g, carbs_g, fat_g")
    .eq("user_id", userId)
    .gte("logged_at", since.toISOString().slice(0, 10))
    .order("logged_at", { ascending: true })
    .order("created_at", { ascending: true });
  return data ?? [];
}

export function proteinTrend(logs: NutritionLog[]): { date: string; value: number }[] {
  const byDay = new Map<string, number>();
  for (const l of logs) byDay.set(l.logged_at, (byDay.get(l.logged_at) ?? 0) + l.protein_g);
  return [...byDay.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([date, value]) => ({ date, value: Math.round(value) }));
}
