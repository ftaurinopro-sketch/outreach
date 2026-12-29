"use client";

import { useState } from "react";
import { BODY_REGIONS, BODY_VIEWBOX_W, BODY_VIEWBOX_H, NEUTRAL_SHARED, NEUTRAL_FRONT_ONLY, NEUTRAL_BACK_ONLY, muscleLabel } from "@/lib/strength/muscles";
import type { MuscleGroupVolume } from "@/lib/strength/queries";

const VB = `0 0 ${BODY_VIEWBOX_W} ${BODY_VIEWBOX_H}`;

// Fixed thresholds (hard sets in the last 28 days), not relative to your
// own max — so "untrained" always means the same thing across sessions.
const TIERS = [
  { max: 0, grad: null, label: "Non allenato", swatch: "var(--surface-raised)" },
  { max: 7, grad: "url(#tier-1)", label: "Fino a 7", swatch: "var(--series-blue)" },
  { max: 15, grad: "url(#tier-2)", label: "8–15", swatch: "var(--series-orange)" },
  { max: Infinity, grad: "url(#tier-3)", label: "16+", swatch: "var(--series-red)" },
] as const;

function tierOf(value: number): 0 | 1 | 2 | 3 {
  if (value <= 0) return 0;
  if (value <= 7) return 1;
  if (value <= 15) return 2;
  return 3;
}

export default function MuscleBodyMap({ volumes }: { volumes: MuscleGroupVolume[] }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const volumeByMuscle = new Map(volumes.map((v) => [v.muscleGroup, v.hardSets]));

  const regionValues = BODY_REGIONS.map((r) => ({
    region: r,
    value: r.muscles.reduce((sum, m) => sum + (volumeByMuscle.get(m) ?? 0), 0),
  }));

  const unmapped = volumes.filter((v) => !BODY_REGIONS.some((r) => r.muscles.includes(v.muscleGroup)));

  function renderView(view: "front" | "back") {
    const views = regionValues.filter((r) => r.region.view === view);
    const neutral = [...NEUTRAL_SHARED, ...(view === "front" ? NEUTRAL_FRONT_ONLY : NEUTRAL_BACK_ONLY)];
    return (
      <svg viewBox={VB} className="w-full overflow-visible">
        {/* One shared soft-focus pass over the whole figure melts the seams between
            adjacent muscle polygons into a continuous silhouette instead of a set of
            separately-outlined plates. */}
        <g filter="url(#body-smooth)">
          {neutral.map((s) => (
            <path key={s.key} d={s.d} fill="var(--surface-raised)" stroke="none" />
          ))}

          {views.map(({ region, value }) => {
            const tier = TIERS[tierOf(value)];
            return (
              <g key={region.key} filter={tierOf(value) === 3 ? "url(#muscle-glow)" : undefined}>
                {region.shapes.map((d, i) => (
                  <path key={i} d={d} fill={tier.grad ?? tier.swatch} stroke="none" />
                ))}
              </g>
            );
          })}
        </g>

        {/* Crisp hover hit-areas and highlight ring, drawn outside the blur pass. */}
        {views.map(({ region }) => {
          const isHovered = hovered === region.key;
          return (
            <g
              key={`${region.key}-hit`}
              onMouseEnter={() => setHovered(region.key)}
              onMouseLeave={() => setHovered(null)}
              style={{ cursor: "pointer" }}
            >
              {region.shapes.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill="transparent"
                  stroke={isHovered ? "var(--foreground)" : "none"}
                  strokeWidth={1.1}
                  strokeOpacity={0.9}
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
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="tier-1" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5fa7f2" />
            <stop offset="100%" stopColor="#2f6fc2" />
          </linearGradient>
          <linearGradient id="tier-2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f2a35f" />
            <stop offset="100%" stopColor="#c2622f" />
          </linearGradient>
          <linearGradient id="tier-3" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff8f8f" />
            <stop offset="100%" stopColor="#eb6263" />
          </linearGradient>
          <filter id="muscle-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="1.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="body-smooth" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="0.9" />
          </filter>
        </defs>
      </svg>

      <div className="relative grid grid-cols-2 gap-6 px-2">
        <div
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{ background: "radial-gradient(ellipse 70% 60% at 50% 35%, color-mix(in srgb, var(--series-blue) 14%, transparent), transparent)" }}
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
          "Serie dure per gruppo muscolare, ultimi 28 giorni"
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-white/5 pt-3">
        {TIERS.map((t) => (
          <span key={t.label} className="flex items-center gap-1.5 text-xs text-[var(--foreground-muted)]">
            <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: t.swatch }} />
            {t.label}
          </span>
        ))}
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
