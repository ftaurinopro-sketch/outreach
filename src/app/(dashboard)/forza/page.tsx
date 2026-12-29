import { PersonStanding, TrendingUp, BarChart3 } from "lucide-react";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { getMuscleGroupVolumes, getTopLiftTrends, getWeeklyVolume } from "@/lib/strength/queries";
import MuscleBodyMap from "@/components/MuscleBodyMap";
import LiftTrendsCard from "@/components/LiftTrendsCard";
import WeeklyVolumeBars from "@/components/WeeklyVolumeBars";
import SyncHevyButton from "@/components/SyncHevyButton";

function SectionHeader({ icon: Icon, label }: { icon: typeof PersonStanding; label: string }) {
  return (
    <div className="mb-2 mt-7 flex items-center gap-2">
      <Icon className="h-4 w-4" style={{ color: "var(--series-blue)" }} />
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--foreground-muted)]">{label}</p>
    </div>
  );
}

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
          <SectionHeader icon={PersonStanding} label="Mappa muscolare" />
          <div
            className="rounded-2xl border border-white/10 p-4 pt-5 shadow-[0_0_0_1px_rgba(255,255,255,0.02),0_12px_32px_-12px_rgba(0,0,0,0.5)]"
            style={{ background: "linear-gradient(175deg, var(--surface-raised), var(--surface))" }}
          >
            <MuscleBodyMap volumes={volumes} />
          </div>

          <SectionHeader icon={TrendingUp} label="1RM stimato" />
          <LiftTrendsCard trends={trends} />

          <SectionHeader icon={BarChart3} label="Volume settimanale (kg sollevati)" />
          <div
            className="rounded-2xl border border-white/10 p-4 shadow-[0_0_0_1px_rgba(255,255,255,0.02),0_12px_32px_-12px_rgba(0,0,0,0.5)]"
            style={{ background: "linear-gradient(175deg, var(--surface-raised), var(--surface))" }}
          >
            <WeeklyVolumeBars weeks={weeklyVolume} />
          </div>
        </>
      )}
    </div>
  );
}
