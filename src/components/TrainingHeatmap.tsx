"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { DayVolume } from "@/lib/training/queries";

function bucketOpacity(minutes: number): number {
  if (minutes <= 0) return 0;
  if (minutes < 30) return 0.3;
  if (minutes < 60) return 0.55;
  if (minutes < 120) return 0.8;
  return 1;
}

// GitHub-contributions-style calendar: one column per week, Mon-Sun rows,
// intensity by minutes trained that day on a single hue (sequential by
// opacity) — the heatmap shape from the reel, built from real synced
// Strava sessions rather than invented data.
function toWeeks(byDay: DayVolume[]): DayVolume[][] {
  const weeks: DayVolume[][] = [];
  let current: DayVolume[] = [];
  for (const day of byDay) {
    const dow = new Date(day.date).getDay(); // 0 = Sunday
    if (dow === 1 && current.length > 0) {
      weeks.push(current);
      current = [];
    }
    current.push(day);
  }
  if (current.length > 0) weeks.push(current);
  return weeks;
}

export default function TrainingHeatmap({
  byDay,
  totalHours,
  totalSessions,
  stravaConnected,
}: {
  byDay: DayVolume[];
  totalHours: number;
  totalSessions: number;
  stravaConnected: boolean;
}) {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const weeks = toWeeks(byDay);

  async function handleSync() {
    setSyncing(true);
    setError(null);
    const res = await fetch("/api/connections/strava/sync", { method: "POST" });
    setSyncing(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Errore nella sincronizzazione.");
      return;
    }
    router.refresh();
  }

  if (totalSessions === 0) {
    return (
      <div className="mb-5 rounded-xl border border-dashed border-white/15 bg-black/25 backdrop-blur-2xl backdrop-saturate-150 p-4">
        <p className="text-sm text-[var(--foreground-muted)]">
          {stravaConnected
            ? "Nessuna sessione sincronizzata ancora."
            : "Collega Strava per vedere qui il volume di allenamento."}
        </p>
        {stravaConnected && (
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="mt-3 rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-white/5 disabled:opacity-50"
          >
            {syncing ? "Sincronizzo…" : "Sincronizza da Strava"}
          </button>
        )}
        {error && <p className="mt-2 text-xs text-[var(--status-critical)]">{error}</p>}
      </div>
    );
  }

  return (
    <div className="mb-5 rounded-xl border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150 p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-base font-semibold text-[var(--foreground)]">
          {totalHours} ore in {totalSessions} sessioni, ultimi 6 mesi.
        </p>
        {stravaConnected && (
          <button
            type="button"
            onClick={handleSync}
            disabled={syncing}
            className="shrink-0 rounded-lg border border-white/10 px-2.5 py-1 text-xs font-medium text-[var(--foreground-muted)] hover:bg-white/5 disabled:opacity-50"
          >
            {syncing ? "…" : "Sincronizza"}
          </button>
        )}
      </div>
      {error && <p className="mt-1 text-xs text-[var(--status-critical)]">{error}</p>}

      <div className="mt-4 flex gap-[3px] overflow-x-auto pb-1">
        {weeks.map((week, i) => (
          <div key={i} className="flex flex-col gap-[3px]">
            {week.map((day) => (
              <div
                key={day.date}
                title={`${new Date(day.date).toLocaleDateString("it-IT", { day: "numeric", month: "short" })} — ${day.minutes} min`}
                className="h-[10px] w-[10px] shrink-0 rounded-[2px]"
                style={{
                  backgroundColor: day.minutes > 0 ? "var(--series-blue)" : "var(--surface-raised)",
                  opacity: day.minutes > 0 ? bucketOpacity(day.minutes) : 1,
                }}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
