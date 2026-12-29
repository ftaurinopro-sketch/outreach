import { createSupabaseUserClient } from "@/lib/supabase/user";
import { getNutritionTarget, getLogsSince, proteinTrend } from "@/lib/nutrition/queries";
import { sumMacros } from "@/lib/nutrition/types";
import NutritionCard from "@/components/NutritionCard";

export default async function NutrizionePage() {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const today = new Date().toISOString().slice(0, 10);
  const [target, recentLogs] = await Promise.all([
    getNutritionTarget(supabase, user.id),
    getLogsSince(supabase, user.id, 14),
  ]);
  const todayLogs = recentLogs.filter((l) => l.logged_at === today);
  const todayTotals = sumMacros(todayLogs);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
      <h1 className="text-xl font-semibold text-[var(--foreground)]">Nutrizione</h1>
      <p className="mt-1 text-sm text-[var(--foreground-muted)]">Macro di oggi rispetto al tuo target, e il trend proteine.</p>

      <div className="mt-6">
        <NutritionCard target={target} todayTotals={todayTotals} todayLogs={todayLogs} proteinTrend={proteinTrend(recentLogs)} />
      </div>
    </div>
  );
}
