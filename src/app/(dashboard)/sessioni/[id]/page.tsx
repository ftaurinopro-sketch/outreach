import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseUserClient, getCurrentUser } from "@/lib/supabase/user";
import { getSessionById } from "@/lib/training/sessionDetail";
import { normalizeSport, SPORT_LABELS } from "@/lib/training/sport";
import { getValidStravaAccessToken, fetchStravaActivityStreams, fetchStravaActivityLaps, type StravaStreams } from "@/lib/integrations/strava";
import StreamChart from "@/components/StreamChart";
import GlassCard from "@/components/GlassCard";
import CardSource from "@/components/CardSource";
import RouteShape from "@/components/RouteShape";

function downsample(xs: number[], ys: number[], maxPoints = 120): { x: number; y: number }[] {
  const n = Math.min(xs.length, ys.length);
  if (n === 0) return [];
  const step = Math.max(1, Math.floor(n / maxPoints));
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i += step) {
    if (ys[i] != null) out.push({ x: xs[i], y: ys[i] });
  }
  return out;
}

function formatMMSS(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = Math.round(totalSeconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  return h > 0 ? `${h}h ${m}min` : `${m}min`;
}

export default async function SessionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseUserClient();
  const user = await getCurrentUser();
  if (!user) return null;

  const session = await getSessionById(supabase, user.id, id);
  if (!session) notFound();

  const sport = normalizeSport(session.activity_type);
  const distanceKm = session.distance_meters ? session.distance_meters / 1000 : null;
  const avgSpeedKmh = distanceKm && session.duration_seconds > 0 ? distanceKm / (session.duration_seconds / 3600) : null;

  let streams: StravaStreams | null = null;
  let laps: Awaited<ReturnType<typeof fetchStravaActivityLaps>> = [];
  if (session.source === "strava") {
    const token = await getValidStravaAccessToken(supabase, user.id);
    if (token) {
      [streams, laps] = await Promise.all([
        fetchStravaActivityStreams(token, session.external_id),
        fetchStravaActivityLaps(token, session.external_id),
      ]);
    }
  }

  const time = streams?.time?.data ?? [];
  const hrData = streams?.heartrate?.data;
  const speedData = streams?.velocity_smooth?.data;
  const altData = streams?.altitude?.data;
  const distData = streams?.distance?.data;

  const hrPoints = hrData ? downsample(time, hrData) : [];
  const isPaceSport = sport === "run";
  const paceOrSpeedPoints = speedData
    ? downsample(
        time,
        speedData.map((v) => (v > 0.3 ? (isPaceSport ? 1000 / (v * 60) : v * 3.6) : NaN)).filter((v) => Number.isFinite(v))
      )
    : [];
  const elevationPoints = altData && distData ? downsample(distData, altData) : [];

  const avgHr = hrData && hrData.length > 0 ? Math.round(hrData.reduce((a, b) => a + b, 0) / hrData.length) : null;
  const maxHr = hrData && hrData.length > 0 ? Math.max(...hrData) : null;
  const elevationGain =
    altData && altData.length > 1
      ? Math.round(altData.reduce((gain, a, i) => (i > 0 && a > altData[i - 1] ? gain + (a - altData[i - 1]) : gain), 0))
      : null;

  const latlng = streams?.latlng?.data ?? null;
  const stats = [
    { label: "Durata", value: formatDuration(session.duration_seconds) },
    distanceKm ? { label: "Distanza", value: `${distanceKm.toFixed(1)} km` } : null,
    avgSpeedKmh ? { label: "Velocità media", value: `${avgSpeedKmh.toFixed(1)} km/h` } : null,
    avgHr ? { label: "FC media", value: `${avgHr} bpm`, color: "var(--metric-heart-rate)" } : null,
    maxHr ? { label: "FC massima", value: `${maxHr} bpm`, color: "var(--metric-heart-rate)" } : null,
    elevationGain !== null ? { label: "Dislivello +", value: `${elevationGain} m` } : null,
  ].filter(Boolean) as { label: string; value: string; color?: string }[];

  return (
    <div className="mx-auto max-w-5xl px-5 py-5 lg:px-8 lg:py-6">
      <Link href="/storico" className="text-xs text-[var(--foreground-muted)] hover:underline">
        ← Piano & storico
      </Link>
      <h1 className="mt-2 text-xl font-semibold text-[var(--foreground)] lg:text-2xl">{session.name || SPORT_LABELS[sport]}</h1>
      <p className="mt-1 text-sm text-[var(--foreground-muted)]">
        {new Date(session.started_at).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })} ·{" "}
        {SPORT_LABELS[sport]}
      </p>

      <div className="enter-stagger mt-4 flex flex-col gap-3">
        {latlng && latlng.length > 1 && (
          <GlassCard>
            <p className="mb-2 text-sm font-medium text-[var(--foreground)]">Percorso</p>
            <RouteShape latlng={latlng} width={600} height={220} />
            <CardSource>percorso GPS, primi/ultimi 500m nascosti</CardSource>
          </GlassCard>
        )}

        <GlassCard>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            {stats.map((s) => (
              <div key={s.label}>
                <p className="text-xs text-[var(--foreground-muted)]">{s.label}</p>
                <p className="text-lg font-light tracking-tight" style={{ color: s.color ?? "var(--foreground)" }}>
                  {s.value}
                </p>
              </div>
            ))}
          </div>
        </GlassCard>

        {session.source !== "strava" || time.length === 0 ? (
          <GlassCard interactive={false}>
            <p className="text-sm text-[var(--foreground-muted)]">
              {session.source === "strava"
                ? "Dati al secondo non disponibili per questa sessione."
                : `Analisi dettagliata (frequenza cardiaca, passo, altimetria) disponibile solo per le sessioni sincronizzate da Strava — questa viene da ${session.source}.`}
            </p>
          </GlassCard>
        ) : (
          <>
            {hrPoints.length >= 2 && (
              <GlassCard>
                <p className="mb-2 text-sm font-medium text-[var(--foreground)]">Frequenza cardiaca</p>
                <StreamChart points={hrPoints} unit=" bpm" color="var(--metric-heart-rate)" xFormat="mmss" />
              </GlassCard>
            )}
            {paceOrSpeedPoints.length >= 2 && (
              <GlassCard>
                <p className="mb-2 text-sm font-medium text-[var(--foreground)]">{isPaceSport ? "Passo (min/km)" : "Velocità (km/h)"}</p>
                <StreamChart points={paceOrSpeedPoints} unit={isPaceSport ? "" : " km/h"} color="var(--metric-pace)" xFormat="mmss" />
              </GlassCard>
            )}
            {elevationPoints.length >= 2 && (
              <GlassCard>
                <p className="mb-2 text-sm font-medium text-[var(--foreground)]">Altimetria</p>
                <StreamChart points={elevationPoints} unit=" m" color="var(--foreground-muted)" xFormat="km" />
              </GlassCard>
            )}
          </>
        )}

        {laps.length > 1 && (
          <GlassCard interactive={false}>
            <p className="mb-2 text-sm font-medium text-[var(--foreground)]">Split</p>
            <div className="-mx-[var(--card-padding)] overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/5 text-[var(--foreground-muted)]">
                    <th className="px-[var(--card-padding)] py-2 font-medium">#</th>
                    <th className="px-3 py-2 font-medium">Distanza</th>
                    <th className="px-3 py-2 font-medium">Tempo</th>
                    <th className="px-3 py-2 font-medium">FC media</th>
                  </tr>
                </thead>
                <tbody>
                  {laps.map((lap) => (
                    <tr key={lap.lap_index} className="border-b border-white/5 last:border-0">
                      <td className="px-[var(--card-padding)] py-2 text-[var(--foreground)]">{lap.lap_index}</td>
                      <td className="px-3 py-2 text-[var(--foreground)]">{(lap.distance / 1000).toFixed(2)} km</td>
                      <td className="px-3 py-2 text-[var(--foreground)]">{formatMMSS(lap.moving_time)}</td>
                      <td className="px-3 py-2 text-[var(--foreground)]">{lap.average_heartrate ? `${Math.round(lap.average_heartrate)} bpm` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassCard>
        )}
      </div>
    </div>
  );
}
