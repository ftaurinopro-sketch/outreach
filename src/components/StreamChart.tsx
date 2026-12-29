"use client";

import { useRef, useState } from "react";

type Point = { x: number; y: number };

const WIDTH = 320;
const HEIGHT = 140;
const PAD = { top: 12, right: 8, bottom: 20, left: 8 };

// A function prop can't cross the server/client boundary (this chart is a
// client component, its caller usually a server component), so the x-axis
// format is picked from a fixed set instead of passed in as a callback.
function formatX(mode: "mmss" | "km", x: number): string {
  if (mode === "km") return `${(x / 1000).toFixed(1)} km`;
  const m = Math.floor(x / 60);
  const s = Math.round(x % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default function StreamChart({
  points,
  unit,
  color = "var(--series-blue)",
  xFormat,
}: {
  points: Point[];
  unit: string;
  color?: string;
  xFormat: "mmss" | "km";
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);

  if (points.length < 2) return null;

  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const xSpan = maxX - minX || 1;
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const ySpan = maxY - minY || 1;
  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;

  function xFor(x: number): number {
    return PAD.left + ((x - minX) / xSpan) * plotW;
  }
  function yFor(y: number): number {
    return PAD.top + plotH - ((y - minY) / ySpan) * plotH;
  }

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"}${xFor(p.x)},${yFor(p.y)}`).join(" ");
  const areaPath = `${linePath} L${xFor(points[points.length - 1].x)},${PAD.top + plotH} L${xFor(points[0].x)},${PAD.top + plotH} Z`;

  function handleMove(clientX: number) {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const relX = ((clientX - rect.left) / rect.width) * WIDTH;
    let nearest = 0;
    let nearestDist = Infinity;
    points.forEach((p, i) => {
      const dist = Math.abs(xFor(p.x) - relX);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = i;
      }
    });
    setHoverIndex(nearest);
  }

  const hovered = hoverIndex !== null ? points[hoverIndex] : null;
  const gridSteps = [minY, (minY + maxY) / 2, maxY];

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
          <line key={i} x1={PAD.left} x2={WIDTH - PAD.right} y1={yFor(g)} y2={yFor(g)} stroke="var(--hairline)" strokeWidth={1} />
        ))}

        <path d={areaPath} fill={color} opacity={0.1} stroke="none" />
        <path d={linePath} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

        {hovered && hoverIndex !== null && (
          <>
            <line
              x1={xFor(hovered.x)}
              x2={xFor(hovered.x)}
              y1={PAD.top}
              y2={PAD.top + plotH}
              stroke="var(--baseline)"
              strokeWidth={1}
              strokeDasharray="4 3"
            />
            <circle cx={xFor(hovered.x)} cy={yFor(hovered.y)} r={5} fill={color} stroke="var(--surface)" strokeWidth={2} />
          </>
        )}
      </svg>

      {hovered && (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-md border border-white/10 bg-[var(--surface-raised)] px-2 py-1 text-xs whitespace-nowrap text-[var(--foreground)] shadow-lg"
          style={{ left: `${(xFor(hovered.x) / WIDTH) * 100}%` }}
        >
          <span className="font-semibold">
            {Math.round(hovered.y * 10) / 10}
            {unit}
          </span>{" "}
          <span className="text-[var(--foreground-muted)]">{formatX(xFormat, hovered.x)}</span>
        </div>
      )}

      <div className="mt-1 flex justify-between text-[10px] text-[var(--foreground-muted)]">
        <span>{formatX(xFormat, points[0].x)}</span>
        <span>{formatX(xFormat, points[points.length - 1].x)}</span>
      </div>
    </div>
  );
}
