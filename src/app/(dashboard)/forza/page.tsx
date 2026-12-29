import { createSupabaseUserClient, getCurrentUser } from "@/lib/supabase/user";
import { getMuscleGroupVolumes, getTopLiftTrends, getWeeklyVolume } from "@/lib/strength/queries";
import { muscleLabel } from "@/lib/strength/muscles";
import MuscleBodyMap from "@/components/MuscleBodyMap";
import LiftTrendsCard from "@/components/LiftTrendsCard";
import WeeklyVolumeBars from "@/components/WeeklyVolumeBars";
import SetsPerMuscleBars from "@/components/SetsPerMuscleBars";
import SyncHevyButton from "@/components/SyncHevyButton";
import GlassCard from "@/components/GlassCard";

export default async function ForzaPage() {
  const supabase = await createSupabaseUserClient();
  const user = await getCurrentUser();
  if (!user) return null;

  const { data: account } = await supabase
    .from("connected_accounts")
    .select("status")
    .eq("user_id", user.id)
    .eq("provider", "hevy")
    .maybeSingle();

  if (!account || account.status !== "connected") {
    return (
      <div className="mx-auto max-w-2xl px-6 py-10">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)]">Forza</h1>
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

  const totalHardSets = volumes.reduce((sum, v) => sum + v.hardSets, 0);
  const top = volumes[0];

  return (
    <div className="mx-auto max-w-7xl px-5 py-5 lg:px-8 lg:py-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          {volumes.length > 0 && top ? (
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)] lg:text-3xl">
              <span style={{ color: "var(--accent)" }}>{muscleLabel(top.muscleGroup)}</span> guida il carico.{" "}
              <span className="text-[var(--foreground-muted)]">
                {top.hardSets} serie dure negli ultimi 28 giorni.
              </span>
            </h1>
          ) : (
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)] lg:text-3xl">Forza</h1>
          )}
          <p className="mt-1 text-sm text-[var(--foreground-muted)]">
            {volumes.length > 0
              ? `${volumes.length} gruppi allenati / ${totalHardSets} serie dure / dati Hevy`
              : "Carico per gruppo muscolare, 1RM stimato, volume settimanale — dati Hevy."}
          </p>
        </div>
        <SyncHevyButton />
      </div>

      {volumes.length === 0 ? (
        <p className="mt-6 text-sm text-[var(--foreground-muted)]">
          Nessun allenamento sincronizzato ancora — premi &quot;Sincronizza da Hevy&quot; qui sopra.
        </p>
      ) : (
        <div className="enter-stagger mt-4 grid grid-cols-1 gap-3 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <GlassCard className="h-full">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--foreground-muted)]">Mappa muscolare — ultimi 28 giorni</p>
                  <p className="mt-0.5 text-2xl font-bold text-[var(--foreground)]">
                    {totalHardSets} <span className="text-sm font-medium text-[var(--foreground-muted)]">serie dure</span>
                  </p>
                </div>
              </div>
              <div className="mt-3">
                <MuscleBodyMap volumes={volumes} />
              </div>
            </GlassCard>
          </div>

          <div className="flex flex-col gap-3 lg:col-span-5">
            <LiftTrendsCard trends={trends} />
            <GlassCard>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--foreground-muted)]">Volume settimanale</p>
              <p className="mt-0.5 text-xl font-bold text-[var(--foreground)]">
                {weeklyVolume.length > 0 ? `${weeklyVolume[weeklyVolume.length - 1].volumeKg.toLocaleString("it-IT")} kg` : "—"}{" "}
                <span className="text-sm font-medium text-[var(--foreground-muted)]">ultima settimana</span>
              </p>
              <div className="mt-3">
                <WeeklyVolumeBars weeks={weeklyVolume} />
              </div>
            </GlassCard>
          </div>

          <div className="lg:col-span-12">
            <GlassCard>
              <p className="text-xs font-medium uppercase tracking-wide text-[var(--foreground-muted)]">
                Serie per gruppo muscolare — {volumes.length} allenati, ultimi 28 giorni
              </p>
              <div className="mt-3">
                <SetsPerMuscleBars volumes={volumes} />
              </div>
            </GlassCard>
          </div>
        </div>
      )}
    </div>
  );
}
