"use client";

import { useEffect, useRef, useState } from "react";
import GlassCard from "@/components/GlassCard";
import CardTag from "@/components/CardTag";
import type { RecoveryDriver } from "@/lib/bodyMetrics/recovery";

function colorForScore(score: number): string {
  if (score >= 67) return "var(--status-good)";
  if (score >= 34) return "var(--status-warning)";
  return "var(--status-critical)";
}

function toneForScore(score: number): "good" | "warning" | "critical" {
  if (score >= 67) return "good";
  if (score >= 34) return "warning";
  return "critical";
}

function labelForScore(score: number): string {
  if (score >= 67) return "Pronto a spingere";
  if (score >= 34) return "Recupero parziale";
  return "Serve riposo";
}

// A driver's own color, so the same quantity (HRV, heart rate, sleep)
// reads as the same color everywhere else it shows up on the page.
const DRIVER_COLOR: Record<string, string> = {
  HRV: "var(--metric-hrv)",
  "FC a riposo": "var(--metric-heart-rate)",
  Sonno: "var(--metric-sleep)",
};

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

// Animates 0 -> score once on mount (ring sweep + count-up), not on every
// re-render, so switching tabs elsewhere on the page doesn't replay it.
function useCountUp(target: number, durationMs = 900): number {
  const [value, setValue] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf: number;
    const start = performance.now();
    function tick(now: number) {
      const progress = reduced ? 1 : Math.min(1, (now - start) / durationMs);
      setValue(target * easeOutCubic(progress));
      if (progress < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // target is only read once intentionally — this is a mount-time entrance, not a live binding.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return value;
}

export default function RecoveryRing({
  score,
  drivers,
  source,
  history,
}: {
  score: number | null;
  sparklineValues?: number[];
  deltaVs7d?: number | null;
  drivers?: RecoveryDriver[];
  source?: "wearable" | "computed";
  history?: number[];
}) {
  const size = 136;
  const stroke = 11;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const animated = useCountUp(score ?? 0);

  if (score === null) {
    return (
      <GlassCard className="flex h-full flex-col items-center justify-center text-center">
        <div
          className="flex items-center justify-center rounded-full border-4 border-dashed"
          style={{ width: size, height: size, borderColor: "var(--hairline)" }}
        >
          <span className="px-4 text-xs text-[var(--foreground-muted)]">Collega un wearable o aggiungi una misurazione</span>
        </div>
      </GlassCard>
    );
  }

  const color = colorForScore(score);
  const dash = (animated / 100) * circumference;

  return (
    <GlassCard className="flex h-full flex-col">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-[var(--foreground)]">Readiness</p>
        <CardTag tone={toneForScore(score)}>{labelForScore(score)}</CardTag>
      </div>
      <div className="mt-2 flex flex-1 items-center gap-4">
        <div className="relative shrink-0" style={{ width: size, height: size }}>
          <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
            <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--hairline)" strokeWidth={stroke} />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={color}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={`${dash} ${circumference - dash}`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-4xl font-light tracking-tight text-[var(--foreground)]">{Math.round(animated)}</span>
          </div>
        </div>

        {drivers && drivers.length > 0 && (
          <div className="flex flex-1 flex-col gap-2">
            {drivers.map((d) => (
              <div key={d.label} className="flex items-center gap-2 text-xs">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: DRIVER_COLOR[d.label] ?? "var(--foreground-muted)" }} />
                <span className="font-medium text-[var(--foreground)]">{d.label}</span>
                <span className="text-[var(--foreground-muted)]">{d.detail}</span>
              </div>
            ))}
          </div>
        )}
      </div>
      {source === "computed" && (
        <p className="mt-2 text-[10px] text-[var(--foreground-muted)]">Stimato da HRV, FC a riposo e sonno</p>
      )}
      {history && history.length >= 3 && (
        <div className="mt-3 border-t border-white/5 pt-2.5">
          <p className="mb-1.5 text-[10px] text-[var(--foreground-muted)]">Ultimi {history.length} giorni</p>
          <div className="flex items-end gap-[3px]" style={{ height: 24 }}>
            {history.map((v, i) => (
              <div
                key={i}
                className="bar-grow flex-1 rounded-sm"
                style={{ height: `${Math.max(8, v)}%`, backgroundColor: colorForScore(v) }}
              />
            ))}
          </div>
        </div>
      )}
    </GlassCard>
  );
}
