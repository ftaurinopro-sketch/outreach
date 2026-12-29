"use client";

import { useEffect, useRef } from "react";

// Full-screen photo behind the glass UI (Glass style spec): sharp, no blur,
// a slow ~50s zoom, and a few pixels of parallax shift toward the cursor.
export default function BackgroundPhoto({ src, credit }: { src: string; credit: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    function handleMove(e: MouseEvent) {
      if (!ref.current) return;
      const x = (e.clientX / window.innerWidth - 0.5) * -14;
      const y = (e.clientY / window.innerHeight - 0.5) * -14;
      ref.current.style.transform = `translate(${x}px, ${y}px) scale(1.08)`;
    }
    window.addEventListener("mousemove", handleMove);
    return () => window.removeEventListener("mousemove", handleMove);
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[var(--background)]">
      <div
        ref={ref}
        className="absolute inset-[-20px] bg-cover bg-center"
        style={{ backgroundImage: `url(${src})`, animation: "photo-zoom 50s ease-in-out infinite alternate" }}
      />
      <div
        className="absolute inset-0"
        style={{
          background: "linear-gradient(180deg, rgba(8,13,20,0.45) 0%, rgba(8,13,20,0.3) 35%, rgba(8,13,20,0.45) 100%)",
        }}
      />
      <p className="absolute bottom-2 right-3 text-[10px] text-white/25">{credit}</p>
    </div>
  );
}
