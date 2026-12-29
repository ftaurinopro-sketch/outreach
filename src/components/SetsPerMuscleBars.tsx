import { muscleLabel } from "@/lib/strength/muscles";
import type { MuscleGroupVolume } from "@/lib/strength/queries";

export default function SetsPerMuscleBars({ volumes }: { volumes: MuscleGroupVolume[] }) {
  const max = Math.max(1, ...volumes.map((v) => v.hardSets));

  return (
    <div className="space-y-2.5">
      {volumes.map((v) => (
        <div key={v.muscleGroup} className="flex items-center gap-3">
          <span className="w-24 shrink-0 truncate text-xs text-[var(--foreground-muted)]">{muscleLabel(v.muscleGroup)}</span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/5">
            <div
              className="h-full rounded-full"
              style={{ width: `${(v.hardSets / max) * 100}%`, background: "linear-gradient(90deg, #eb6263, #ff8f8f)" }}
            />
          </div>
          <span className="w-6 shrink-0 text-right text-xs font-semibold text-[var(--foreground)]">{v.hardSets}</span>
        </div>
      ))}
    </div>
  );
}
