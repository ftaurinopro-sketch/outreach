import { daysUntil, formatSecondsAsTime, type RaceRow } from "@/lib/races/types";
import { PHASES, currentPhase, timelinePosition } from "@/lib/races/phases";
import GlassCard from "@/components/GlassCard";
import CardTag from "@/components/CardTag";
import CardSource from "@/components/CardSource";
import CountUp from "@/components/CountUp";

export function SeasonTimeline({ daysUntilRace }: { daysUntilRace: number }) {
  const phase = currentPhase(daysUntilRace);
  const markerLeft = timelinePosition(daysUntilRace) * 100;

  return (
    <div className="mt-3">
      <div className="relative h-2 w-full overflow-visible rounded-full">
        <div className="flex h-full w-full overflow-hidden rounded-full">
          {PHASES.map((p) => (
            <div
              key={p.key}
              style={{ flexGrow: p.days, backgroundColor: "var(--accent)", opacity: p.opacity }}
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

  if (upcoming.length === 0) return null;

  const next = upcoming[0];
  const rest = upcoming.slice(1, 4);
  const days = daysUntil(next.race_date);

  return (
    <GlassCard className="mb-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-[var(--foreground)]">Prossima gara</p>
        <CardTag>{next.name}</CardTag>
      </div>
      <p className="mt-1 text-3xl font-light tracking-tight text-[var(--foreground)]">
        {days === 0 ? "Oggi" : <CountUp value={days} />}
        {days > 0 && <span className="text-base text-[var(--foreground-muted)]"> giorni</span>}
      </p>
      {next.goal_time_seconds && (
        <p className="mt-0.5 text-xs" style={{ color: "var(--accent)" }}>
          Obiettivo {formatSecondsAsTime(next.goal_time_seconds)}
        </p>
      )}

      <SeasonTimeline daysUntilRace={days} />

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
      <CardSource>{next.best_time_seconds ? `miglior tempo ${formatSecondsAsTime(next.best_time_seconds)}` : "inserita a mano"}</CardSource>
    </GlassCard>
  );
}
