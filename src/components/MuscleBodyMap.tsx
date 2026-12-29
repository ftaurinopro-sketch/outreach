"use client";

import { useState } from "react";
import { BODY_REGIONS, muscleLabel } from "@/lib/strength/muscles";
import type { MuscleGroupVolume } from "@/lib/strength/queries";

const VB = "0 0 140 240";

// Sequential, single hue, light→dark in 5 discrete bins — easier to read
// at this size than a continuous gradient, and keeps the same "how loaded"
// story everywhere else in the app uses a single accent color for.
function binOpacity(value: number, max: number): number {
  if (value <= 0 || max <= 0) return 0;
  const ratio = value / max;
  if (ratio > 0.75) return 1;
  if (ratio > 0.5) return 0.75;
  if (ratio > 0.25) return 0.5;
  return 0.25;
}

function Silhouette() {
  return (
    <g stroke="var(--hairline)" strokeWidth={1.5} fill="none">
      <ellipse cx={70} cy={14} rx={12} ry={13} />
      <path d="M44 30 Q70 24 96 30 L100 150 Q70 158 40 150 Z" />
      <path d="M40 150 L38 232 M100 150 L102 232" />
    </g>
  );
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
    return (
      <svg viewBox={VB} className="w-full">
        <Silhouette />
        {views.map(({ region, value }) => (
          <g key={region.key} onMouseEnter={() => setHovered(region.key)} onMouseLeave={() => setHovered(null)}>
            {region.shapes.map((s, i) => (
              <rect
                key={i}
                x={s.x}
                y={s.y}
                width={s.w}
                height={s.h}
                rx={s.rx}
                fill="var(--series-blue)"
                opacity={value > 0 ? binOpacity(value, maxValue) : 0.08}
                stroke="var(--surface)"
                strokeWidth={1}
              />
            ))}
          </g>
        ))}
      </svg>
    );
  }

  const hoveredRegion = BODY_REGIONS.find((r) => r.key === hovered);
  const hoveredValue = hoveredRegion ? regionValues.find((r) => r.region.key === hoveredRegion.key)?.value : null;

  return (
    <div>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="mb-1 text-center text-xs text-[var(--foreground-muted)]">Davanti</p>
          {renderView("front")}
        </div>
        <div>
          <p className="mb-1 text-center text-xs text-[var(--foreground-muted)]">Dietro</p>
          {renderView("back")}
        </div>
      </div>

      <div className="mt-2 h-5 text-center text-xs text-[var(--foreground-muted)]">
        {hoveredRegion ? (
          <span>
            <span className="font-medium text-[var(--foreground)]">{muscleLabel(hoveredRegion.muscles[0])}</span>: {hoveredValue} serie dure
          </span>
        ) : (
          "Serie dure per gruppo muscolare, ultimi 28 giorni"
        )}
      </div>

      {unmapped.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-white/5 pt-3 text-xs text-[var(--foreground-muted)]">
          {unmapped.map((v) => (
            <span key={v.muscleGroup}>
              {muscleLabel(v.muscleGroup)}: {v.hardSets}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
