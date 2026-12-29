"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { daysUntil, formatSecondsAsTime, raceTypeLabel, type RaceRow } from "@/lib/races/types";
import { SeasonTimeline } from "@/components/RaceCountdownCard";
import GlassCard from "@/components/GlassCard";

export default function AllRacesTimeline({ races }: { races: RaceRow[] }) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const upcoming = races.filter((r) => daysUntil(r.race_date) >= 0).sort((a, b) => a.race_date.localeCompare(b.race_date));

  async function handleDelete(id: string) {
    if (!confirm("Eliminare questa gara?")) return;
    setDeletingId(id);
    const res = await fetch(`/api/races/${id}`, { method: "DELETE" });
    setDeletingId(null);
    if (res.ok) router.refresh();
  }

  if (upcoming.length === 0) {
    return (
      <GlassCard className="mb-4 border-dashed" interactive={false}>
        <p className="text-sm text-[var(--foreground-muted)]">Nessuna gara in programma — aggiungine una dalla home.</p>
      </GlassCard>
    );
  }

  return (
    <div className="enter-stagger mb-4 space-y-3">
      {upcoming.map((race) => {
        const days = daysUntil(race.race_date);
        return (
          <GlassCard key={race.id}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-semibold text-[var(--foreground)]">{race.name}</p>
              <div className="flex items-center gap-2">
                <p className="text-xs text-[var(--foreground-muted)]">
                  {new Date(race.race_date).toLocaleDateString("it-IT", { day: "numeric", month: "long" })}
                </p>
                <button
                  type="button"
                  onClick={() => handleDelete(race.id)}
                  disabled={deletingId === race.id}
                  aria-label="Elimina gara"
                  className="text-[var(--foreground-muted)] hover:text-[var(--status-critical)] disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">
              {raceTypeLabel(race.discipline)} · {days === 0 ? "è oggi" : `tra ${days} giorni`}
              {race.goal_time_seconds ? ` · obiettivo ${formatSecondsAsTime(race.goal_time_seconds)}` : ""}
            </p>
            <SeasonTimeline daysUntilRace={days} />
          </GlassCard>
        );
      })}
    </div>
  );
}
