import { Flag } from "lucide-react";
import { buildSeasonTimeline, PHASE_LABELS, PHASE_OPACITY } from "@/lib/races/seasonTimeline";
import { daysUntil, type RaceRow } from "@/lib/races/types";
import GlassCard from "@/components/GlassCard";

export default function SeasonTimelineBar({ races }: { races: RaceRow[] }) {
  const timeline = buildSeasonTimeline(races);
  if (!timeline) return null;

  const { segments, races: markers, todayPosition, monthTicks } = timeline;

  return (
    <GlassCard className="mb-4">
      <p className="text-xs font-medium uppercase tracking-wide text-[var(--foreground-muted)]">Timeline stagionale</p>

      {/* Extra top padding makes room for race markers sitting above the bar. */}
      <div className="relative mt-7 pt-4">
        {markers.map(({ race, position }) => {
          const past = daysUntil(race.race_date) < 0;
          return (
            <div
              key={race.id}
              className="absolute top-0 flex -translate-x-1/2 flex-col items-center"
              style={{ left: `${position * 100}%` }}
            >
              <span
                className="mb-0.5 max-w-[20vw] truncate text-[10px] font-medium sm:max-w-[140px]"
                style={{ color: past ? "var(--foreground-muted)" : "var(--foreground)" }}
                title={race.name}
              >
                {race.name}
              </span>
              <Flag
                className="h-3 w-3"
                style={{ color: past ? "var(--foreground-muted)" : "var(--series-blue)" }}
                strokeWidth={2.5}
                fill={past ? "var(--foreground-muted)" : "var(--series-blue)"}
              />
            </div>
          );
        })}

        <div className="relative h-2 w-full overflow-visible rounded-full">
          <div className="flex h-full w-full overflow-hidden rounded-full">
            {segments.map((s, i) => (
              <div
                key={i}
                style={{
                  flexGrow: Math.max(1, s.end.getTime() - s.start.getTime()),
                  backgroundColor: "var(--series-blue)",
                  opacity: PHASE_OPACITY[s.key],
                }}
                className="h-full"
              />
            ))}
          </div>
          {todayPosition !== null && (
            <div
              className="absolute -top-[3px] h-[14px] w-[2px] -translate-x-1/2 rounded-full bg-[var(--foreground)]"
              style={{ left: `${todayPosition * 100}%` }}
              title="Oggi"
            />
          )}
        </div>

        <div className="relative mt-1.5 h-4">
          {monthTicks.map((m, i) => (
            <span
              key={i}
              className="absolute -translate-x-1/2 text-[10px] uppercase text-[var(--foreground-muted)]"
              style={{ left: `${m.position * 100}%` }}
            >
              {m.label}
            </span>
          ))}
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/5 pt-2.5">
        {(Object.keys(PHASE_LABELS) as (keyof typeof PHASE_LABELS)[]).map((key) => (
          <span key={key} className="flex items-center gap-1.5 text-[11px] text-[var(--foreground-muted)]">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ backgroundColor: "var(--series-blue)", opacity: PHASE_OPACITY[key] }}
            />
            {PHASE_LABELS[key]}
          </span>
        ))}
      </div>
    </GlassCard>
  );
}
