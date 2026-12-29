import type { CalendarMonth } from "@/lib/training/calendar";
import { SPORT_COLORS } from "@/lib/training/sport";
import GlassCard from "@/components/GlassCard";

const WEEKDAY_LABELS = ["L", "M", "M", "G", "V", "S", "D"];

export default function MonthCalendarGrid({ calendar }: { calendar: CalendarMonth }) {
  const { year, month, label, byDay } = calendar;
  const firstOfMonth = new Date(Date.UTC(year, month, 1));
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const leadingBlanks = (firstOfMonth.getUTCDay() + 6) % 7; // Monday-first grid

  const todayKey = new Date().toISOString().slice(0, 10);
  const cells: (string | null)[] = [...Array(leadingBlanks).fill(null)];
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`);
  }

  return (
    <GlassCard className="mb-4">
      <p className="mb-3 text-sm font-medium capitalize text-[var(--foreground)]">{label}</p>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[10px] text-[var(--foreground-muted)]">
        {WEEKDAY_LABELS.map((w, i) => (
          <span key={i}>{w}</span>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1.5">
        {cells.map((key, i) => {
          if (!key) return <div key={i} />;
          const sessions = byDay.get(key) ?? [];
          const isToday = key === todayKey;
          return (
            <div
              key={key}
              className="flex aspect-square flex-col items-center justify-start gap-0.5 rounded-lg border p-1"
              style={{ borderColor: isToday ? "var(--accent)" : "transparent" }}
            >
              <span className="text-[10px]" style={{ color: isToday ? "var(--foreground)" : "var(--foreground-muted)" }}>
                {Number(key.slice(-2))}
              </span>
              <div className="flex w-full flex-1 flex-col items-stretch justify-end gap-0.5">
                {sessions.slice(0, 3).map((s, idx) => (
                  <span
                    key={idx}
                    title={`${s.name} · ${s.minutes} min`}
                    className="h-1.5 w-full shrink-0 rounded-sm"
                    style={{ backgroundColor: SPORT_COLORS[s.sport] }}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
}
