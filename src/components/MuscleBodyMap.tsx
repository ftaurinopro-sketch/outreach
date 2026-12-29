"use client";

import { useState } from "react";
import { BODY_REGIONS, BODY_VIEWBOX_W, BODY_VIEWBOX_H, NEUTRAL_SHARED, NEUTRAL_FRONT_ONLY, NEUTRAL_BACK_ONLY, muscleLabel } from "@/lib/strength/muscles";
import type { MuscleGroupVolume } from "@/lib/strength/queries";

const VB = `0 0 ${BODY_VIEWBOX_W} ${BODY_VIEWBOX_H}`;

// Sequential, single hue in 4 discrete bins, matched to a gradient def
// below — bins stay easy to compare at this size, the gradient gives
// each one depth instead of a flat fill.
function bin(value: number, max: number): 0 | 1 | 2 | 3 {
  if (value <= 0 || max <= 0) return 0;
  const ratio = value / max;
  if (ratio > 0.7) return 3;
  if (ratio > 0.4) return 2;
  return 1;
}

export default function MuscleBodyMap({ volumes }: { volumes: MuscleGroupVolume[] }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const volumeByMuscle = new Map(volumes.map((v) => [v.muscleGroup, v.hardSets]));

  const regionValues = BODY_REGIONS.map((r) => ({
    region: r,
    value: r.muscles.reduce((sum, m) => sum + (volumeByMuscle.get(m) ?? 0), 0),
  }));
  const maxValue = Math.max(1, ...regionValues.map((r) => r.value));

  const unmapped = volumes.filter((v) => !BODY_REGIONS.some((r) => r.muscles.includes(v.muscleGroup)));

  function renderView(view: "front" | "back") {
    const views = regionValues.filter((r) => r.region.view === view);
    const neutral = [...NEUTRAL_SHARED, ...(view === "front" ? NEUTRAL_FRONT_ONLY : NEUTRAL_BACK_ONLY)];
    return (
      <svg viewBox={VB} className="w-full overflow-visible">
        <defs>
          <linearGradient id="muscle-1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5fa7f2" />
            <stop offset="100%" stopColor="#2f6fc2" />
          </linearGradient>
          <linearGradient id="muscle-2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4f9bf0" />
            <stop offset="100%" stopColor="#2563c7" />
          </linearGradient>
          <linearGradient id="muscle-3" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8ec3ff" />
            <stop offset="100%" stopColor="#338ced" />
          </linearGradient>
          <filter id="muscle-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="3.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {neutral.map((s) => (
          <rect key={s.key} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.rx} fill="var(--surface-raised)" stroke="var(--hairline)" strokeWidth={1} />
        ))}

        {views.map(({ region, value }) => {
          const b = bin(value, maxValue);
          const isHovered = hovered === region.key;
          return (
            <g
              key={region.key}
              onMouseEnter={() => setHovered(region.key)}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: "pointer" }}
              filter={b === 3 ? "url(#muscle-glow)" : undefined}
            >
              {region.shapes.map((s, i) => (
                <rect
                  key={i}
                  x={s.x}
                  y={s.y}
                  width={s.w}
                  height={s.h}
                  rx={s.rx}
                  fill={b === 0 ? "var(--surface-raised)" : `url(#muscle-${b})`}
                  stroke={isHovered ? "var(--foreground)" : "var(--background)"}
                  strokeWidth={isHovered ? 1.5 : 1.5}
                  opacity={isHovered ? 1 : b === 0 ? 1 : 0.92}
                />
              ))}
            </g>
          );
        })}
      </svg>
    );
  }

  const hoveredRegion = BODY_REGIONS.find((r) => r.key === hovered);
  const hoveredValue = hoveredRegion ? regionValues.find((r) => r.region.key === hoveredRegion.key)?.value : null;

  return (
    <div>
      <div className="relative grid grid-cols-2 gap-6 px-2">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{ background: "radial-gradient(ellipse 70% 60% at 50% 35%, color-mix(in srgb, var(--series-blue) 16%, transparent), transparent)" }}
        />
        <div className="relative">
          <p className="mb-2 text-center text-[11px] font-medium uppercase tracking-wide text-[var(--foreground-muted)]">Davanti</p>
          {renderView("front")}
        </div>
        <div className="relative">
          <p className="mb-2 text-center text-[11px] font-medium uppercase tracking-wide text-[var(--foreground-muted)]">Dietro</p>
          {renderView("back")}
        </div>
      </div>

      <div className="mt-3 flex h-5 items-center justify-center text-center text-xs text-[var(--foreground-muted)]">
        {hoveredRegion ? (
          <span>
            <span className="font-semibold text-[var(--foreground)]">{muscleLabel(hoveredRegion.muscles[0])}</span>
            {" — "}
            <span style={{ color: "var(--series-blue)" }} className="font-semibold">
              {hoveredValue}
            </span>{" "}
            serie dure
          </span>
        ) : (
          "Tocca un gruppo muscolare — serie dure, ultimi 28 giorni"
        )}
      </div>

      {unmapped.length > 0 && (
        <div className="mt-3 flex flex-wrap justify-center gap-2 border-t border-white/5 pt-3">
          {unmapped.map((v) => (
            <span
              key={v.muscleGroup}
              className="rounded-full px-2.5 py-1 text-xs font-medium text-[var(--foreground-muted)]"
              style={{ background: "var(--surface-raised)" }}
            >
              {muscleLabel(v.muscleGroup)} · {v.hardSets}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
