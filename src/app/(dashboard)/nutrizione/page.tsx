import { createSupabaseUserClient, getCurrentUser } from "@/lib/supabase/user";
import { getNutritionTarget, getLogsSince, proteinTrend } from "@/lib/nutrition/queries";
import { sumMacros } from "@/lib/nutrition/types";
import NutritionCard from "@/components/NutritionCard";

export default async function NutrizionePage() {
  const supabase = await createSupabaseUserClient();
  const user = await getCurrentUser();
  if (!user) return null;

  const today = new Date().toISOString().slice(0, 10);
  const [target, recentLogs] = await Promise.all([
    getNutritionTarget(supabase, user.id),
    getLogsSince(supabase, user.id, 14),
  ]);
  const todayLogs = recentLogs.filter((l) => l.logged_at === today);
  const todayTotals = sumMacros(todayLogs);

  return (
    <div className="mx-auto max-w-5xl px-5 py-5 lg:px-8 lg:py-6">
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)] lg:text-3xl">Nutrizione</h1>
      <p className="mt-1 text-sm text-[var(--foreground-muted)]">
        {target
          ? `${Math.round(todayTotals.calories)}/${target.calories} kcal / ${Math.round(todayTotals.protein_g)}g proteine`
          : "Macro di oggi rispetto al tuo target, e il trend proteine."}
      </p>

      <div className="enter-stagger mt-5">
        <NutritionCard target={target} todayTotals={todayTotals} todayLogs={todayLogs} proteinTrend={proteinTrend(recentLogs)} />
      </div>
    </div>
  );
}
