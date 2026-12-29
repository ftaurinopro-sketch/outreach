import GlassCard from "@/components/GlassCard";
import CardSource from "@/components/CardSource";
import type { DayVolume } from "@/lib/training/queries";

const WEEKDAY_LABELS = ["L", "M", "M", "G", "V", "S", "D"];

function mondayOf(date: Date): Date {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7; // 0 = Monday
  d.setDate(d.getDate() - day);
  d.setHours(0, 0, 0, 0);
  return d;
}

export default function WeeklyVolumeCard({ byDay }: { byDay: DayVolume[] }) {
  const today = new Date();
  const monday = mondayOf(today);
  const byDate = new Map(byDay.map((d) => [d.date, d.minutes]));

  const todayKey = today.toISOString().slice(0, 10);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    return { key, weekdayIndex: i, isToday: key === todayKey, isFuture: d > today, minutes: byDate.get(key) ?? 0 };
  });

  const totalMinutes = week.reduce((sum, d) => sum + d.minutes, 0);
  const maxMinutes = Math.max(1, ...week.map((d) => d.minutes));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return (
    <GlassCard className="flex h-full flex-col">
      <p className="text-sm font-medium text-[var(--foreground)]">Volume di questa settimana</p>
      <p className="mt-1 text-3xl font-light tracking-tight text-[var(--foreground)]">
        {hours}
        <span className="text-base text-[var(--foreground-muted)]">h </span>
        {minutes}
        <span className="text-base text-[var(--foreground-muted)]">min</span>
      </p>
      <div className="mt-3 flex flex-1 items-end gap-1.5">
        {week.map((d) => (
          <div key={d.key} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-16 w-full items-end overflow-hidden rounded-sm bg-white/5">
              {!d.isFuture && d.minutes > 0 && (
                <div
                  className="bar-grow w-full rounded-sm"
                  style={{
                    height: `${Math.max(8, (d.minutes / maxMinutes) * 100)}%`,
                    backgroundColor: d.isToday ? "var(--accent)" : "var(--metric-pace)",
                    opacity: d.isToday ? 1 : 0.7,
                  }}
                />
              )}
            </div>
            <span className="text-[10px]" style={{ color: d.isToday ? "var(--foreground)" : "var(--foreground-muted)" }}>
              {WEEKDAY_LABELS[d.weekdayIndex]}
            </span>
          </div>
        ))}
      </div>
      <CardSource>allenamenti sincronizzati</CardSource>
    </GlassCard>
  );
}
