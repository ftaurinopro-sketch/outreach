"use client";

import { useEffect, useRef, useState } from "react";
import type { CoachNote } from "@/lib/coach/types";
import { KIND_COLORS } from "@/lib/coach/types";

type Point3D = { x: number; y: number; z: number; note: CoachNote };

// Evenly spreads n points on a sphere (golden-angle spiral) so the cloud
// never clumps, whatever the note count.
function fibonacciSphere(n: number, radius: number): Omit<Point3D, "note">[] {
  const points: Omit<Point3D, "note">[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - (i / Math.max(1, n - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    points.push({ x: Math.cos(theta) * r * radius, y: y * radius, z: Math.sin(theta) * r * radius });
  }
  return points;
}

export default function CoachMemoryCloud({ notes }: { notes: CoachNote[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || notes.length === 0) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Canvas's fillStyle can't resolve var(--token) itself — read the actual
    // color each token holds once, since canvas isn't part of the DOM cascade.
    const rootStyle = getComputedStyle(document.documentElement);
    const resolvedColor = (cssVar: string) => {
      const match = /var\((--[^),]+)\)/.exec(cssVar);
      return match ? rootStyle.getPropertyValue(match[1]).trim() || cssVar : cssVar;
    };
    const colorFor = (kind: CoachNote["kind"]) => resolvedColor(KIND_COLORS[kind]);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const radius = Math.min(width, height) * 0.36;
    const sphere = fibonacciSphere(notes.length, radius).map((p, i) => ({ ...p, note: notes[i] }));

    let theta = 0;
    let speed = reduced ? 0 : 0.00022;
    let targetSpeed = speed;
    let hovered: { point: { note: CoachNote }; sx: number; sy: number } | null = null;
    let raf: number;
    let lastT = performance.now();
    let mouseX = -1;
    let mouseY = -1;

    function frame(now: number) {
      const dt = now - lastT;
      lastT = now;
      speed += (targetSpeed - speed) * 0.08;
      theta += speed * dt;

      ctx!.clearRect(0, 0, width, height);
      const cx = width / 2;
      const cy = height / 2;
      const focal = radius * 2.2;

      const projected = sphere.map((p) => {
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        const rx = p.x * cosT - p.z * sinT;
        const rz = p.x * sinT + p.z * cosT;
        const scale = focal / (focal + rz + radius);
        return { sx: cx + rx * scale, sy: cy + p.y * scale, scale, note: p.note, rz };
      });

      projected.sort((a, b) => a.rz - b.rz);

      let nearest: typeof projected[number] | null = null;
      let nearestDist = 22;
      for (const p of projected) {
        const d = Math.hypot(p.sx - mouseX, p.sy - mouseY);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = p;
        }
      }

      for (const p of projected) {
        const isHovered = nearest && nearest.note.id === p.note.id;
        const color = colorFor(p.note.kind);
        const dotRadius = Math.max(4, 8 * p.scale) * (isHovered ? 1.7 : 1);
        ctx!.beginPath();
        ctx!.arc(p.sx, p.sy, dotRadius, 0, Math.PI * 2);
        ctx!.fillStyle = color;
        ctx!.globalAlpha = Math.max(0.55, Math.min(1, p.scale));
        ctx!.shadowColor = color;
        ctx!.shadowBlur = isHovered ? 22 : 10;
        ctx!.fill();
        ctx!.globalAlpha = 1;
        ctx!.shadowBlur = 0;
      }

      targetSpeed = nearest ? speed * 0.15 : reduced ? 0 : 0.00022;
      hovered = nearest ? { point: nearest, sx: nearest.sx, sy: nearest.sy } : null;
      setHoveredId((prev) => {
        const id = hovered?.point.note.id ?? null;
        return prev === id ? prev : id;
      });
      setTooltipPos(hovered ? { x: hovered.sx, y: hovered.sy } : null);

      raf = requestAnimationFrame(frame);
    }

    function handleMove(e: MouseEvent) {
      const rect = canvas!.getBoundingClientRect();
      mouseX = e.clientX - rect.left;
      mouseY = e.clientY - rect.top;
    }
    function handleLeave() {
      mouseX = -1;
      mouseY = -1;
    }

    canvas.addEventListener("mousemove", handleMove);
    canvas.addEventListener("mouseleave", handleLeave);
    raf = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("mousemove", handleMove);
      canvas.removeEventListener("mouseleave", handleLeave);
    };
  }, [notes]);

  const hoveredNote = notes.find((n) => n.id === hoveredId) ?? null;

  if (notes.length === 0) {
    return (
      <div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center">
        <p className="text-sm text-[var(--foreground-muted)]">Nessuna nota ancora — aggiungi un obiettivo, un piano o un pensiero.</p>
      </div>
    );
  }

  return (
    <div className="relative h-full min-h-[280px] w-full">
      <canvas ref={canvasRef} className="h-full w-full cursor-default" />
      {hoveredNote && tooltipPos && (
        <div
          className="pointer-events-none absolute z-10 max-w-[200px] -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-lg border px-2.5 py-1.5 text-xs"
          style={{
            left: tooltipPos.x,
            top: tooltipPos.y,
            background: "rgba(10,12,16,0.92)",
            borderColor: KIND_COLORS[hoveredNote.kind],
            color: "var(--foreground)",
          }}
        >
          <span className="font-medium" style={{ color: KIND_COLORS[hoveredNote.kind] }}>
            {hoveredNote.kind}
          </span>
          <p className="mt-0.5 leading-snug">{hoveredNote.text}</p>
        </div>
      )}
    </div>
  );
}
