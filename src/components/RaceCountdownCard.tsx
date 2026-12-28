import { daysUntil, formatSecondsAsTime, type RaceRow } from "@/lib/races/types";
import { PHASES, currentPhase, timelinePosition } from "@/lib/races/phases";

function SeasonTimeline({ daysUntilRace }: { daysUntilRace: number }) {
  const phase = currentPhase(daysUntilRace);
  const markerLeft = timelinePosition(daysUntilRace) * 100;

  return (
    <div className="mt-3">
      <div className="relative h-2 w-full overflow-visible rounded-full">
        <div className="flex h-full w-full overflow-hidden rounded-full">
          {PHASES.map((p) => (
            <div
              key={p.key}
              style={{ flexGrow: p.days, backgroundColor: "var(--series-blue)", opacity: p.opacity }}
              className="h-full first:rounded-l-full last:rounded-r-full"
            />
          ))}
        </div>
        <div
          className="absolute -top-[3px] h-[14px] w-[2px] -translate-x-1/2 rounded-full bg-[var(--foreground)]"
          style={{ left: `${markerLeft}%` }}
          title="Oggi"
        />
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] text-[var(--foreground-muted)]">
        {PHASES.map((p) => (
          <span key={p.key} style={{ color: p.key === phase.key ? "var(--foreground)" : undefined, fontWeight: p.key === phase.key ? 600 : 400 }}>
            {p.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function RaceCountdownCard({ races }: { races: RaceRow[] }) {
  const upcoming = races.filter((r) => daysUntil(r.race_date) >= 0).sort((a, b) => a.race_date.localeCompare(b.race_date));

  if (upcoming.length === 0) {
    return (
      <div className="mb-5 rounded-xl border border-dashed border-white/15 bg-[var(--surface)] p-4">
        <p className="text-sm text-[var(--foreground-muted)]">
          Nessuna gara in programma — aggiungine una per vedere qui il conto alla rovescia e l&apos;obiettivo.
        </p>
      </div>
    );
  }

  const next = upcoming[0];
  const rest = upcoming.slice(1, 4);
  const days = daysUntil(next.race_date);

  return (
    <div className="mb-5 rounded-xl border border-white/10 bg-[var(--surface)] p-4">
      <p className="text-base font-semibold text-[var(--foreground)]">
        {days === 0 ? "È oggi" : `${days} giorni`} a {next.name}.
        {next.goal_time_seconds && <span className="text-[var(--series-blue)]"> L&apos;obiettivo è {formatSecondsAsTime(next.goal_time_seconds)}.</span>}
      </p>

      <SeasonTimeline daysUntilRace={days} />

      {(next.goal_time_seconds || next.best_time_seconds) && (
        <div className="mt-3 flex gap-4 text-xs">
          <div>
            <p className="text-[var(--foreground-muted)]">Obiettivo</p>
            <p className="font-medium text-[var(--foreground)]">{formatSecondsAsTime(next.goal_time_seconds)}</p>
          </div>
          <div>
            <p className="text-[var(--foreground-muted)]">Miglior tempo</p>
            <p className="font-medium text-[var(--foreground)]">{formatSecondsAsTime(next.best_time_seconds)}</p>
          </div>
        </div>
      )}

      {rest.length > 0 && (
        <div className="mt-4 space-y-2 border-t border-white/5 pt-3">
          {rest.map((r) => (
            <div key={r.id} className="flex items-center justify-between text-xs">
              <span className="text-[var(--foreground)]">{r.name}</span>
              <span className="text-[var(--foreground-muted)]">
                {new Date(r.race_date).toLocaleDateString("it-IT", { day: "numeric", month: "short" })}
                {r.goal_time_seconds ? ` · ${formatSecondsAsTime(r.goal_time_seconds)}` : ""}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
