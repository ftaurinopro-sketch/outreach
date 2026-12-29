import type { WeekVolume } from "@/lib/strength/queries";

const BAR_AREA_HEIGHT = 64;

export default function WeeklyVolumeBars({ weeks }: { weeks: WeekVolume[] }) {
  if (weeks.length === 0) {
    return <p className="text-sm text-[var(--foreground-muted)]">Nessun volume registrato ancora.</p>;
  }

  const maxVolume = Math.max(...weeks.map((w) => w.volumeKg));

  return (
    <div>
      <div className="flex items-end gap-2" style={{ height: BAR_AREA_HEIGHT }}>
        {weeks.map((w) => (
          <div key={w.weekLabel} className="flex h-full flex-1 flex-col items-center justify-end" title={`${w.volumeKg} kg`}>
            <div
              className="w-full rounded-sm"
              style={{ height: Math.max(2, (w.volumeKg / maxVolume) * (BAR_AREA_HEIGHT - 4)), backgroundColor: "var(--series-blue)" }}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-2 text-[10px] text-[var(--foreground-muted)]">
        {weeks.map((w) => (
          <span key={w.weekLabel} className="flex-1 text-center">
            {w.weekLabel}
          </span>
        ))}
      </div>
    </div>
  );
}
