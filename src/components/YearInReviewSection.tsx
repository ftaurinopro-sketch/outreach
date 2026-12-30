"use client";

import { useState } from "react";
import type { YearInReview, YearDay } from "@/lib/training/yearInReview";
import { SPORT_COLORS, SPORT_LABELS, SPORT_ORDER } from "@/lib/training/sport";
import GlassCard from "@/components/GlassCard";

function bucketOpacity(minutes: number): number {
  if (minutes <= 0) return 0;
  if (minutes < 30) return 0.35;
  if (minutes < 60) return 0.6;
  if (minutes < 120) return 0.8;
  return 1;
}

function toWeeks(byDay: YearDay[]): YearDay[][] {
  const weeks: YearDay[][] = [];
  let current: YearDay[] = [];
  for (const day of byDay) {
    const dow = new Date(`${day.date}T00:00:00Z`).getUTCDay();
    if (dow === 1 && current.length > 0) {
      weeks.push(current);
      current = [];
    }
    current.push(day);
  }
  if (current.length > 0) weeks.push(current);
  return weeks;
}

export default function YearInReviewSection({ data }: { data: YearInReview }) {
  const [hovered, setHovered] = useState<YearDay | null>(null);
  const weeks = toWeeks(data.byDay);
  const maxMonthHours = Math.max(1, ...data.byMonth.map((m) => m.hours));

  if (data.totalSessions === 0) {
    return (
      <GlassCard className="mb-4 border-dashed" interactive={false}>
        <p className="text-sm text-[var(--foreground-muted)]">
          Nessuna sessione sincronizzata nel {data.year} — collega Strava o Garmin per vedere qui il tuo anno.
        </p>
      </GlassCard>
    );
  }

  return (
    <GlassCard className="mb-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-base font-semibold text-[var(--foreground)]">
            {data.totalHours} ore in {data.totalSessions} sessioni nel {data.year}.
          </p>
          {data.biggestWeekLabel && (
            <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">
              Striscia più lunga: {data.longestStreakDays} giorni di fila · Settimana record: {data.biggestWeekHours}h ({data.biggestWeekLabel})
            </p>
          )}
        </div>
        {hovered && (
          <span className="shrink-0 rounded-lg border border-white/10 bg-[var(--surface-raised)] px-2 py-1 text-[11px] text-[var(--foreground)]">
            {new Date(`${hovered.date}T00:00:00Z`).toLocaleDateString("it-IT", { day: "numeric", month: "short" })}
            {" — "}
            {hovered.minutes > 0 ? `${hovered.minutes} min${hovered.sport ? ` · ${SPORT_LABELS[hovered.sport]}` : ""}` : "riposo"}
          </span>
        )}
      </div>

      {/* Full-year heatmap, single hue (volume only) — a glowing cyan field
          reads as one connected "galaxy", which a different hue per day
          would break up into noise. Per-sport color lives in "Ore per
          sport" below instead. */}
      <div className="mt-4 flex gap-[3px] overflow-x-auto pb-1" onMouseLeave={() => setHovered(null)}>
        {weeks.map((week, i) => (
          <div key={i} className="flex flex-col gap-[3px]">
            {week.map((day) => (
              <div
                key={day.date}
                onMouseEnter={() => setHovered(day)}
                className="h-[9px] w-[9px] shrink-0 cursor-default rounded-[2px]"
                style={{
                  backgroundColor: day.minutes > 0 ? "var(--metric-pace)" : "var(--surface-raised)",
                  opacity: day.minutes > 0 ? bucketOpacity(day.minutes) : 1,
                  boxShadow: day.minutes > 0 ? `0 0 ${4 + bucketOpacity(day.minutes) * 6}px var(--metric-pace)` : "none",
                }}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Hours by month — pixel heights computed directly (a percentage
          height can't resolve against an auto-height flex column). */}
      <div className="mt-6">
        <p className="mb-2 text-xs font-medium text-[var(--foreground-muted)]">Ore per mese</p>
        <div className="flex items-end gap-1.5" style={{ height: 64 }}>
          {data.byMonth.map((m) => (
            <div key={m.month} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <div
                title={`${m.label}: ${m.hours}h`}
                className="w-full rounded-t-[3px]"
                style={{
                  height: Math.max(2, (m.hours / maxMonthHours) * 48),
                  backgroundColor: "var(--accent)",
                  opacity: m.hours > 0 ? 0.85 : 0.15,
                }}
              />
              <span className="text-[9px] text-[var(--foreground-muted)]">{m.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Hours by sport */}
      <div className="mt-6">
        <p className="mb-2 text-xs font-medium text-[var(--foreground-muted)]">Ore per sport</p>
        <div className="space-y-1.5">
          {SPORT_ORDER.filter((sport) => data.bySport.some((s) => s.sport === sport)).map((sport) => {
            const s = data.bySport.find((x) => x.sport === sport)!;
            const widthPct = (s.hours / (data.bySport[0]?.hours || 1)) * 100;
            return (
              <div key={sport} className="flex items-center gap-2">
                <span className="w-16 shrink-0 text-xs text-[var(--foreground-muted)]">{SPORT_LABELS[sport]}</span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/5">
                  <div className="h-full rounded-full" style={{ width: `${widthPct}%`, backgroundColor: SPORT_COLORS[sport] }} />
                </div>
                <span className="w-16 shrink-0 text-right text-xs text-[var(--foreground-muted)]">
                  {s.hours}h · {s.sessions}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </GlassCard>
  );
}
