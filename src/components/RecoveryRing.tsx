"use client";

import { useEffect, useRef, useState } from "react";
import Sparkline from "@/components/Sparkline";
import type { RecoveryDriver } from "@/lib/bodyMetrics/recovery";

function colorForScore(score: number): string {
  if (score >= 67) return "var(--status-good)";
  if (score >= 34) return "var(--status-warning)";
  return "var(--status-critical)";
}

function labelForScore(score: number): string {
  if (score >= 67) return "Pronto a spingere";
  if (score >= 34) return "Recupero parziale";
  return "Serve riposo";
}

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
  sparklineValues,
  deltaVs7d,
  drivers,
  source,
}: {
  score: number | null;
  sparklineValues?: number[];
  deltaVs7d?: number | null;
  drivers?: RecoveryDriver[];
  source?: "wearable" | "computed";
}) {
  const size = 148;
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const animated = useCountUp(score ?? 0);

  if (score === null) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-black/50 backdrop-blur-2xl backdrop-saturate-150 p-6">
        <div
          className="flex items-center justify-center rounded-full border-4 border-dashed"
          style={{ width: size, height: size, borderColor: "var(--hairline)" }}
        >
          <span className="px-4 text-center text-xs text-[var(--foreground-muted)]">
            Collega un wearable o aggiungi una misurazione
          </span>
        </div>
      </div>
    );
  }

  const color = colorForScore(score);
  const dash = (animated / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-white/10 bg-black/50 backdrop-blur-2xl backdrop-saturate-150 p-6">
      <div className="relative" style={{ width: size, height: size }}>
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
          <span className="text-5xl font-semibold text-[var(--foreground)]">{Math.round(animated)}</span>
          <span className="text-[10px] uppercase tracking-wide text-[var(--foreground-muted)]">Recovery</span>
        </div>
      </div>
      <p className="text-sm font-medium" style={{ color }}>
        {labelForScore(score)}
      </p>
      {sparklineValues && sparklineValues.length >= 2 && (
        <div className="flex items-center gap-2">
          <Sparkline values={sparklineValues} color={color} />
          {typeof deltaVs7d === "number" && deltaVs7d !== 0 && (
            <span className="text-[11px] font-medium text-[var(--foreground-muted)]">
              {deltaVs7d > 0 ? "▲" : "▼"} {Math.abs(deltaVs7d)} · 7g
            </span>
          )}
        </div>
      )}
      {drivers && drivers.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 px-2 text-center">
          {drivers.map((d) => (
            <span key={d.label} className="text-[11px] text-[var(--foreground-muted)]">
              <span className="font-medium text-[var(--foreground)]">{d.label}</span> {d.detail}
            </span>
          ))}
        </div>
      )}
      {source === "computed" && (
        <p className="text-[10px] text-[var(--foreground-muted)]">Stimato da HRV, FC a riposo e sonno</p>
      )}
    </div>
  );
}
