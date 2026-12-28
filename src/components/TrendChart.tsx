"use client";

import { useRef, useState } from "react";

type Point = { date: string; value: number };

const WIDTH = 320;
const HEIGHT = 140;
const PAD = { top: 12, right: 8, bottom: 20, left: 8 };

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("it-IT", { day: "2-digit", month: "short" });
}

export default function TrendChart({
  points,
  unit,
  color = "var(--series-blue)",
}: {
  points: Point[];
  unit: string;
  color?: string;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (points.length < 2) return null;

  const values = points.map((p) => p.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;

  function xFor(i: number): number {
    return PAD.left + (i / (points.length - 1)) * plotW;
  }
  function yFor(v: number): number {
    return PAD.top + plotH - ((v - min) / span) * plotH;
  }

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"}${xFor(i)},${yFor(p.value)}`).join(" ");
  const areaPath = `${linePath} L${xFor(points.length - 1)},${PAD.top + plotH} L${xFor(0)},${PAD.top + plotH} Z`;

  function handleMove(clientX: number) {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * WIDTH;
    let nearest = 0;
    let nearestDist = Infinity;
    points.forEach((_, i) => {
      const dist = Math.abs(xFor(i) - relX);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = i;
      }
    });
    setHoverIndex(nearest);
  }

  const hovered = hoverIndex !== null ? points[hoverIndex] : null;
  const gridSteps = [min, (min + max) / 2, max];

  return (
    <div className="relative w-full select-none">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full touch-none"
        onMouseMove={(e) => handleMove(e.clientX)}
        onMouseLeave={() => setHoverIndex(null)}
        onTouchMove={(e) => handleMove(e.touches[0].clientX)}
        onTouchEnd={() => setHoverIndex(null)}
      >
        {gridSteps.map((g, i) => (
          <line
            key={i}
            x1={PAD.left}
            x2={WIDTH - PAD.right}
            y1={yFor(g)}
            y2={yFor(g)}
            stroke="var(--hairline)"
            strokeWidth={1}
          />
        ))}

        <path d={areaPath} fill={color} opacity={0.1} stroke="none" />
        <path d={linePath} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {/* end marker, >=8px diameter, 2px surface ring */}
        <circle cx={xFor(points.length - 1)} cy={yFor(values[values.length - 1])} r={6} fill={color} stroke="var(--surface)" strokeWidth={2} />

        {hovered && hoverIndex !== null && (
          <>
            <line
              x1={xFor(hoverIndex)}
              x2={xFor(hoverIndex)}
              y1={PAD.top}
              y2={PAD.top + plotH}
              stroke="var(--baseline)"
              strokeWidth={1}
              strokeDasharray="4 3"
            />
            <circle cx={xFor(hoverIndex)} cy={yFor(hovered.value)} r={5} fill={color} stroke="var(--surface)" strokeWidth={2} />
          </>
        )}
      </svg>

      {hovered && (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-md border border-white/10 bg-[var(--surface-raised)] px-2 py-1 text-xs whitespace-nowrap text-[var(--foreground)] shadow-lg"
          style={{ left: `${(xFor(hoverIndex!) / WIDTH) * 100}%` }}
        >
          <span className="font-semibold">
            {hovered.value}
            {unit}
          </span>{" "}
          <span className="text-[var(--foreground-muted)]">{formatShortDate(hovered.date)}</span>
        </div>
      )}

      <div className="mt-1 flex justify-between text-[10px] text-[var(--foreground-muted)]">
        <span>{formatShortDate(points[0].date)}</span>
        <span>{formatShortDate(points[points.length - 1].date)}</span>
      </div>
    </div>
  );
}
