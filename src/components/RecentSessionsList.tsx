import Link from "next/link";
import { normalizeSport, SPORT_COLORS, SPORT_LABELS } from "@/lib/training/sport";
import type { TrainingSession } from "@/lib/training/sessionDetail";

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}min` : `${m}min`;
}

function formatDistance(meters: number | null): string | null {
  if (!meters) return null;
  return `${(meters / 1000).toFixed(1)} km`;
}

export default function RecentSessionsList({ sessions }: { sessions: TrainingSession[] }) {
  if (sessions.length === 0) {
    return <p className="text-sm text-[var(--foreground-muted)]">Nessuna sessione sincronizzata ancora.</p>;
  }

  return (
    <div
      className="divide-y divide-white/5 border"
      style={{ background: "var(--card-bg)", backdropFilter: "blur(var(--card-blur))", borderColor: "var(--card-border)", borderRadius: "var(--card-radius)" }}
    >
      {sessions.map((s) => {
        const sport = normalizeSport(s.activity_type);
        const distance = formatDistance(s.distance_meters);
        return (
          <Link
            key={s.id}
            href={`/sessioni/${s.id}`}
            className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-white/5"
          >
            <div className="flex items-center gap-3">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: SPORT_COLORS[sport] }} />
              <div>
                <p className="text-sm font-medium text-[var(--foreground)]">{s.name || SPORT_LABELS[sport]}</p>
                <p className="text-xs text-[var(--foreground-muted)]">
                  {new Date(s.started_at).toLocaleDateString("it-IT", { day: "numeric", month: "short" })} ·{" "}
                  {formatDuration(s.duration_seconds)}
                  {distance ? ` · ${distance}` : ""}
                </p>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
