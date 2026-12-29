import { Bike, Dumbbell, Footprints, Waves, Activity as ActivityIcon } from "lucide-react";
import GlassCard from "@/components/GlassCard";
import CardSource from "@/components/CardSource";
import { normalizeSport, SPORT_LABELS, SPORT_COLORS, type Sport } from "@/lib/training/sport";
import type { TrainingSession } from "@/lib/training/sessionDetail";

const SPORT_ICON: Record<Sport, typeof ActivityIcon> = {
  run: Footprints,
  bike: Bike,
  swim: Waves,
  strength: Dumbbell,
  other: ActivityIcon,
};

function relativeDay(iso: string): string {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days <= 0) return "oggi";
  if (days === 1) return "ieri";
  return `${days} giorni fa`;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}min` : `${m}min`;
}

export default function LastWorkoutCard({ session }: { session: TrainingSession | null }) {
  if (!session) {
    return (
      <GlassCard className="flex h-full flex-col justify-center text-center">
        <p className="text-sm text-[var(--foreground-muted)]">Nessun allenamento registrato ancora.</p>
      </GlassCard>
    );
  }

  const sport = normalizeSport(session.activity_type);
  const Icon = SPORT_ICON[sport];
  const color = SPORT_COLORS[sport];
  const distanceKm = session.distance_meters ? session.distance_meters / 1000 : null;
  const paceMinPerKm = distanceKm && sport === "run" ? session.duration_seconds / 60 / distanceKm : null;

  return (
    <GlassCard className="flex h-full flex-col">
      <p className="text-sm font-medium text-[var(--foreground)]">Ultimo allenamento</p>
      <div className="mt-2 flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: `${color}1f` }}>
          <Icon className="h-[18px] w-[18px]" style={{ color }} strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[var(--foreground)]">{session.name || SPORT_LABELS[sport]}</p>
          <p className="text-xs text-[var(--foreground-muted)]">
            {relativeDay(session.started_at)} · {formatDuration(session.duration_seconds)}
            {distanceKm ? ` · ${distanceKm.toFixed(1)} km` : ""}
            {paceMinPerKm ? ` · ${Math.floor(paceMinPerKm)}:${String(Math.round((paceMinPerKm % 1) * 60)).padStart(2, "0")}/km` : ""}
          </p>
        </div>
      </div>
      <CardSource>{session.source}</CardSource>
    </GlassCard>
  );
}
