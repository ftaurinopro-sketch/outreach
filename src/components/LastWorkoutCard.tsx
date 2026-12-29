import { Bike, Dumbbell, Footprints, Waves, Activity as ActivityIcon } from "lucide-react";
import GlassCard from "@/components/GlassCard";
import CardSource from "@/components/CardSource";
import RouteShape from "@/components/RouteShape";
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

export default function LastWorkoutCard({
  session,
  routeLatLng,
}: {
  session: TrainingSession | null;
  routeLatLng?: [number, number][] | null;
}) {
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
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-medium text-[var(--foreground)]">Ultimo allenamento</p>
        {distanceKm && <p className="text-lg font-light tracking-tight text-[var(--foreground)]">{distanceKm.toFixed(1)} km</p>}
      </div>
      <div className="mt-1 flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 shrink-0" style={{ color }} strokeWidth={2} />
        <p className="truncate text-xs text-[var(--foreground-muted)]">
          {session.name || SPORT_LABELS[sport]} · {relativeDay(session.started_at)} · {formatDuration(session.duration_seconds)}
          {paceMinPerKm ? ` · ${Math.floor(paceMinPerKm)}:${String(Math.round((paceMinPerKm % 1) * 60)).padStart(2, "0")}/km` : ""}
        </p>
      </div>
      {routeLatLng && routeLatLng.length > 1 ? (
        <div className="mt-2 flex flex-1 items-center justify-center">
          <RouteShape latlng={routeLatLng} color={color} />
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center">
          <Icon className="h-10 w-10 opacity-15" style={{ color }} strokeWidth={1.5} />
        </div>
      )}
      <CardSource>{session.source}{routeLatLng ? " · percorso GPS, primi/ultimi 500m nascosti" : ""}</CardSource>
    </GlassCard>
  );
}
