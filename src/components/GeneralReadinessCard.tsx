import type { Discipline } from "@/lib/races/types";
import type { ReadinessStatus } from "@/lib/training/readiness";
import GlassCard from "@/components/GlassCard";
import CardSource from "@/components/CardSource";

const STATUS_LABEL: Record<ReadinessStatus, string> = {
  pronto: "Pronto",
  quasi: "Quasi pronto",
  base: "Serve più base",
};

const GROUPS: { title: string; keys: Discipline[] }[] = [
  { title: "Corsa", keys: ["5k", "10k", "half_marathon", "marathon", "ultra"] },
  { title: "Hyrox", keys: ["hyrox"] },
  { title: "Triathlon", keys: ["triathlon_sprint", "triathlon_olympic", "triathlon_70_3", "triathlon_full"] },
];

export default function GeneralReadinessCard({
  phase,
  readiness,
}: {
  phase: { label: string; description: string };
  readiness: { key: Discipline; label: string; status: ReadinessStatus }[];
}) {
  const byKey = new Map(readiness.map((r) => [r.key, r]));
  const visibleGroups = GROUPS.map((group) => ({ ...group, items: group.keys.map((k) => byKey.get(k)).filter((r) => r != null) })).filter(
    (group) => group.items.length > 0
  );

  return (
    <GlassCard className="mb-4">
      <p className="text-base font-semibold text-[var(--foreground)]">
        Nessuna gara in programma. Fase: {phase.label}.
      </p>
      <p className="mt-1 text-xs text-[var(--foreground-muted)]">{phase.description}</p>

      {visibleGroups.length > 0 && (
        <div className="mt-4 space-y-3">
          {visibleGroups.map((group) => (
            <div key={group.title}>
              <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-[var(--foreground-muted)]">{group.title}</p>
              <div className="flex flex-wrap gap-1.5">
                {group.items.map((r) => {
                  const opacity = r.status === "pronto" ? 1 : r.status === "quasi" ? 0.6 : 0.3;
                  return (
                    <span
                      key={r.key}
                      className="rounded-full px-2.5 py-1 text-[11px] font-medium"
                      style={{ backgroundColor: "var(--accent)", opacity: opacity * 0.22, color: "var(--foreground)" }}
                    >
                      <span style={{ opacity: 0.6 + opacity * 0.4 }}>
                        {r.label} · {STATUS_LABEL[r.status]}
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <CardSource>Stima approssimativa dal volume di allenamento sincronizzato, non da un test di performance</CardSource>
    </GlassCard>
  );
}
