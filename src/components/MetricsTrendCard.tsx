"use client";

import { useState } from "react";
import TrendChart from "@/components/TrendChart";
import type { MetricType } from "@/lib/bodyMetrics/types";

type Series = {
  key: MetricType;
  label: string;
  unit: string;
  color: string;
  points: { date: string; value: number }[];
};

function formatLatest(value: number, unit: string): string {
  const text = Number.isInteger(value) ? String(value) : value.toFixed(1);
  return unit ? `${text} ${unit}` : text;
}

export default function MetricsTrendCard({ series, defaultKey }: { series: Series[]; defaultKey?: MetricType }) {
  const available = series.filter((s) => s.points.length >= 2);
  const [selected, setSelected] = useState<MetricType | undefined>(
    available.find((s) => s.key === defaultKey)?.key ?? available[0]?.key
  );

  if (available.length === 0) return null;
  const active = available.find((s) => s.key === selected) ?? available[0];
  const latest = active.points[active.points.length - 1];
  const first = active.points[0];
  const change = Number((latest.value - first.value).toFixed(1));

  return (
    <div className="mb-6 rounded-xl border border-white/10 bg-black/50 backdrop-blur-2xl backdrop-saturate-150 p-4">
      <div className="flex flex-wrap gap-2 overflow-x-auto">
        {available.map((s) => (
          <button
            key={s.key}
            type="button"
            onClick={() => setSelected(s.key)}
            className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold transition"
            style={
              s.key === active.key
                ? { background: s.color, color: "#0b0b0b" }
                : { border: "1px solid rgba(255,255,255,0.12)", color: "var(--foreground-muted)" }
            }
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="mt-4 flex items-baseline justify-between">
        <div>
          <p className="text-2xl font-semibold text-[var(--foreground)]">{formatLatest(latest.value, active.unit)}</p>
          <p className="text-xs text-[var(--foreground-muted)]">{active.label} — ultimi 30 giorni</p>
        </div>
        {change !== 0 && (
          <p
            className="text-xs font-medium"
            style={{ color: change > 0 ? "var(--status-good)" : "var(--status-critical)" }}
          >
            {change > 0 ? "▲" : "▼"} {Math.abs(change)}
            {active.unit}
          </p>
        )}
      </div>

      <div className="mt-3">
        <TrendChart points={active.points} unit={active.unit ? ` ${active.unit}` : ""} color={active.color} />
      </div>
    </div>
  );
}
