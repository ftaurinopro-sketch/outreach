"use client";

import { useEffect, useState } from "react";
import GlassCard from "@/components/GlassCard";

const DEFAULT_ITEMS = ["Allenamento", "Proteine", "10k passi", "Mobilità", "A letto presto", "Niente alcol"];

function todayKey(): string {
  return `checklist:${new Date().toISOString().slice(0, 10)}`;
}

// Non-negotiables, ticked off through the day — saved in the browser only
// (per the spec), keyed by date so it resets on its own every morning.
export default function DailyChecklist() {
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // One-time hydration from localStorage after mount (SSR has no access to
    // it, so this can't be a lazy initial state without a hydration mismatch).
    try {
      const raw = localStorage.getItem(todayKey());
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setChecked(JSON.parse(raw));
    } catch {
      // ignore corrupt/unavailable storage
    }
    setLoaded(true);
  }, []);

  function toggle(item: string) {
    const next = { ...checked, [item]: !checked[item] };
    setChecked(next);
    try {
      localStorage.setItem(todayKey(), JSON.stringify(next));
    } catch {
      // storage unavailable (private browsing) — state still updates in memory
    }
  }

  const doneCount = DEFAULT_ITEMS.filter((i) => checked[i]).length;

  return (
    <GlassCard className="flex h-full flex-col">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-[var(--foreground)]">Checklist di oggi</p>
        <span className="text-xs text-[var(--foreground-muted)]">
          {doneCount}/{DEFAULT_ITEMS.length}
        </span>
      </div>
      <div className="mt-2 flex flex-1 flex-col gap-1.5">
        {DEFAULT_ITEMS.map((item) => {
          const done = loaded && checked[item];
          return (
            <button
              key={item}
              type="button"
              onClick={() => toggle(item)}
              className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 text-left text-sm transition-colors hover:bg-white/5"
            >
              <span
                className="flex h-4 w-4 shrink-0 items-center justify-center rounded-[5px] border transition-colors"
                style={{
                  borderColor: done ? "var(--metric-readiness)" : "var(--hairline)",
                  backgroundColor: done ? "var(--metric-readiness)" : "transparent",
                }}
              >
                {done && (
                  <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none">
                    <path d="M2 6l2.5 2.5L10 3" stroke="#0b0b0b" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </span>
              <span style={{ color: done ? "var(--foreground-muted)" : "var(--foreground)", textDecoration: done ? "line-through" : "none" }}>
                {item}
              </span>
            </button>
          );
        })}
      </div>
    </GlassCard>
  );
}
