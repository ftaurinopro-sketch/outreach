"use client";

import { useState } from "react";
import TrendChart from "@/components/TrendChart";
import type { LiftTrend } from "@/lib/strength/queries";

export default function LiftTrendsCard({ trends }: { trends: LiftTrend[] }) {
  const available = trends.filter((t) => t.points.length >= 2);
  const [selected, setSelected] = useState<string | undefined>(available[0]?.exerciseTitle);

  if (available.length === 0) {
    return <p className="text-sm text-[var(--foreground-muted)]">Serve pi&ugrave; storico per vedere un trend — continua a loggare su Hevy.</p>;
  }

  const active = available.find((t) => t.exerciseTitle === selected) ?? available[0];
  const latest = active.points[active.points.length - 1];

  return (
    <div
      className="rounded-2xl border border-white/10 p-4 shadow-[0_0_0_1px_rgba(255,255,255,0.02),0_12px_32px_-12px_rgba(0,0,0,0.5)]"
      style={{ background: "linear-gradient(175deg, var(--surface-raised), var(--surface))" }}
    >
      <div className="flex flex-wrap gap-2 overflow-x-auto">
        {available.map((t) => (
          <button
            key={t.exerciseTitle}
            type="button"
            onClick={() => setSelected(t.exerciseTitle)}
            className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition"
            style={
              t.exerciseTitle === active.exerciseTitle
                ? { background: "var(--series-violet)", color: "#0b0b0b" }
                : { border: "1px solid rgba(255,255,255,0.12)", color: "var(--foreground-muted)" }
            }
          >
            {t.exerciseTitle}
          </button>
        ))}
      </div>

      <div className="mt-4">
        <p className="text-2xl font-semibold text-[var(--foreground)]">{latest.value} kg</p>
        <p className="text-xs text-[var(--foreground-muted)]">1RM stimato (Epley) — {active.exerciseTitle}</p>
      </div>

      <div className="mt-3">
        <TrendChart points={active.points} unit=" kg" color="var(--series-violet)" />
      </div>
    </div>
  );
}
