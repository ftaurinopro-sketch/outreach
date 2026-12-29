import { createSupabaseUserClient } from "@/lib/supabase/user";
import { getMuscleGroupVolumes, getTopLiftTrends, getWeeklyVolume } from "@/lib/strength/queries";
import MuscleBodyMap from "@/components/MuscleBodyMap";
import LiftTrendsCard from "@/components/LiftTrendsCard";
import WeeklyVolumeBars from "@/components/WeeklyVolumeBars";
import SyncHevyButton from "@/components/SyncHevyButton";

export default async function ForzaPage() {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: account } = await supabase
    .from("connected_accounts")
    .select("status")
    .eq("user_id", user.id)
    .eq("provider", "hevy")
    .maybeSingle();

  if (!account || account.status !== "connected") {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
        <h1 className="text-xl font-semibold text-[var(--foreground)]">Forza</h1>
        <p className="mt-2 text-sm text-[var(--foreground-muted)]">
          Collega Hevy da Connessioni per vedere qui il carico per gruppo muscolare, il 1RM stimato e il volume settimanale.
        </p>
      </div>
    );
  }

  const [volumes, trends, weeklyVolume] = await Promise.all([
    getMuscleGroupVolumes(supabase, user.id),
    getTopLiftTrends(supabase, user.id),
    getWeeklyVolume(supabase, user.id),
  ]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
      <h1 className="text-xl font-semibold text-[var(--foreground)]">Forza</h1>
      <p className="mt-1 text-sm text-[var(--foreground-muted)]">Carico per gruppo muscolare, 1RM stimato, volume settimanale.</p>

      <div className="mt-4">
        <SyncHevyButton />
      </div>

      {volumes.length === 0 ? (
        <p className="text-sm text-[var(--foreground-muted)]">
          Nessun allenamento sincronizzato ancora — premi &quot;Sincronizza da Hevy&quot; qui sopra.
        </p>
      ) : (
        <>
          <div className="rounded-xl border border-white/10 bg-[var(--surface)] p-4">
            <MuscleBodyMap volumes={volumes} />
          </div>

          <p className="mb-2 mt-6 text-xs font-medium uppercase tracking-wide text-[var(--foreground-muted)]">1RM stimato</p>
          <LiftTrendsCard trends={trends} />

          <p className="mb-2 mt-6 text-xs font-medium uppercase tracking-wide text-[var(--foreground-muted)]">Volume settimanale (kg sollevati)</p>
          <div className="rounded-xl border border-white/10 bg-[var(--surface)] p-4">
            <WeeklyVolumeBars weeks={weeklyVolume} />
          </div>
        </>
      )}
    </div>
  );
}
