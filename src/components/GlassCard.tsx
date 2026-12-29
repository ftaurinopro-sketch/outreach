"use client";

import { useRef } from "react";

// The one card shell every screen is built from (Glass style spec): frosted
// photo-backed glass, lifts and tilts a few degrees toward the cursor with a
// soft light spot — skipped entirely for anyone who asked for less motion.
export default function GlassCard({
  children,
  className = "",
  interactive = true,
}: {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!interactive || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = x / rect.width;
    const py = y / rect.height;
    ref.current.style.setProperty("--tilt-x", `${(py - 0.5) * -6}deg`);
    ref.current.style.setProperty("--tilt-y", `${(px - 0.5) * 6}deg`);
    ref.current.style.setProperty("--spot-x", `${x}px`);
    ref.current.style.setProperty("--spot-y", `${y}px`);
    ref.current.style.setProperty("--spot-opacity", "1");
    ref.current.style.setProperty("--lift", "-4px");
  }

  function handleMouseLeave() {
    if (!ref.current) return;
    ref.current.style.setProperty("--tilt-x", "0deg");
    ref.current.style.setProperty("--tilt-y", "0deg");
    ref.current.style.setProperty("--spot-opacity", "0");
    ref.current.style.setProperty("--lift", "0px");
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`group relative overflow-hidden border shadow-[0_1px_0_rgba(255,255,255,0.08)_inset,0_20px_50px_-20px_rgba(0,0,0,0.75)] transition-transform duration-200 ease-out motion-reduce:transform-none ${className}`}
      style={{
        background: "var(--card-bg)",
        backdropFilter: `blur(var(--card-blur)) saturate(150%)`,
        WebkitBackdropFilter: `blur(var(--card-blur)) saturate(150%)`,
        borderColor: "var(--card-border)",
        borderRadius: "var(--card-radius)",
        padding: "var(--card-padding)",
        transform: interactive
          ? "perspective(800px) rotateX(var(--tilt-x, 0deg)) rotateY(var(--tilt-y, 0deg)) translateY(var(--lift, 0px))"
          : undefined,
      }}
    >
      {interactive && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[var(--spot-opacity,0)] transition-opacity duration-200"
          style={{
            background: "radial-gradient(260px circle at var(--spot-x,50%) var(--spot-y,50%), rgba(255,255,255,0.12), transparent 70%)",
          }}
        />
      )}
      <div className="relative">{children}</div>
    </div>
  );
}
