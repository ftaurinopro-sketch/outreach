import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseUserClient, getCurrentUser } from "@/lib/supabase/user";
import { getSessionById } from "@/lib/training/sessionDetail";
import { normalizeSport, SPORT_LABELS } from "@/lib/training/sport";
import { getValidStravaAccessToken, fetchStravaActivityStreams, fetchStravaActivityLaps, type StravaStreams } from "@/lib/integrations/strava";
import StreamChart from "@/components/StreamChart";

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

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
      <Link href="/storico" className="text-xs text-[var(--foreground-muted)] hover:underline">
        ← Piano & storico
      </Link>
      <h1 className="mt-2 text-xl font-semibold text-[var(--foreground)]">{session.name || SPORT_LABELS[sport]}</h1>
      <p className="mt-1 text-sm text-[var(--foreground-muted)]">
        {new Date(session.started_at).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" })} ·{" "}
        {SPORT_LABELS[sport]}
      </p>

      <div className="mt-4 grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150 p-3">
          <p className="text-xs text-[var(--foreground-muted)]">Durata</p>
          <p className="text-base font-semibold text-[var(--foreground)]">{formatDuration(session.duration_seconds)}</p>
        </div>
        {distanceKm && (
          <div className="rounded-lg border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150 p-3">
            <p className="text-xs text-[var(--foreground-muted)]">Distanza</p>
            <p className="text-base font-semibold text-[var(--foreground)]">{distanceKm.toFixed(1)} km</p>
          </div>
        )}
        {avgSpeedKmh && (
          <div className="rounded-lg border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150 p-3">
            <p className="text-xs text-[var(--foreground-muted)]">Velocità media</p>
            <p className="text-base font-semibold text-[var(--foreground)]">{avgSpeedKmh.toFixed(1)} km/h</p>
          </div>
        )}
        {avgHr && (
          <div className="rounded-lg border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150 p-3">
            <p className="text-xs text-[var(--foreground-muted)]">FC media</p>
            <p className="text-base font-semibold text-[var(--foreground)]">{avgHr} bpm</p>
          </div>
        )}
        {maxHr && (
          <div className="rounded-lg border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150 p-3">
            <p className="text-xs text-[var(--foreground-muted)]">FC massima</p>
            <p className="text-base font-semibold text-[var(--foreground)]">{maxHr} bpm</p>
          </div>
        )}
        {elevationGain !== null && (
          <div className="rounded-lg border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150 p-3">
            <p className="text-xs text-[var(--foreground-muted)]">Dislivello +</p>
            <p className="text-base font-semibold text-[var(--foreground)]">{elevationGain} m</p>
          </div>
        )}
      </div>

      {session.source !== "strava" || time.length === 0 ? (
        <p className="mt-6 text-sm text-[var(--foreground-muted)]">
          {session.source === "strava"
            ? "Dati al secondo non disponibili per questa sessione."
            : `Analisi dettagliata (frequenza cardiaca, passo, altimetria) disponibile solo per le sessioni sincronizzate da Strava — questa viene da ${session.source}.`}
        </p>
      ) : (
        <div className="mt-6 space-y-6">
          {hrPoints.length >= 2 && (
            <div>
              <p className="mb-2 text-xs font-medium text-[var(--foreground-muted)]">Frequenza cardiaca</p>
              <StreamChart points={hrPoints} unit=" bpm" color="var(--series-red)" xFormat="mmss" />
            </div>
          )}
          {paceOrSpeedPoints.length >= 2 && (
            <div>
              <p className="mb-2 text-xs font-medium text-[var(--foreground-muted)]">{isPaceSport ? "Passo (min/km)" : "Velocità (km/h)"}</p>
              <StreamChart points={paceOrSpeedPoints} unit={isPaceSport ? "" : " km/h"} color="var(--series-blue)" xFormat="mmss" />
            </div>
          )}
          {elevationPoints.length >= 2 && (
            <div>
              <p className="mb-2 text-xs font-medium text-[var(--foreground-muted)]">Altimetria</p>
              <StreamChart points={elevationPoints} unit=" m" color="var(--series-green)" xFormat="km" />
            </div>
          )}
        </div>
      )}

      {laps.length > 1 && (
        <div className="mt-6">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[var(--foreground-muted)]">Split</p>
          <div className="overflow-hidden rounded-xl border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/5 text-[var(--foreground-muted)]">
                  <th className="px-3 py-2 font-medium">#</th>
                  <th className="px-3 py-2 font-medium">Distanza</th>
                  <th className="px-3 py-2 font-medium">Tempo</th>
                  <th className="px-3 py-2 font-medium">FC media</th>
                </tr>
              </thead>
              <tbody>
                {laps.map((lap) => (
                  <tr key={lap.lap_index} className="border-b border-white/5 last:border-0">
                    <td className="px-3 py-2 text-[var(--foreground)]">{lap.lap_index}</td>
                    <td className="px-3 py-2 text-[var(--foreground)]">{(lap.distance / 1000).toFixed(2)} km</td>
                    <td className="px-3 py-2 text-[var(--foreground)]">{formatMMSS(lap.moving_time)}</td>
                    <td className="px-3 py-2 text-[var(--foreground)]">{lap.average_heartrate ? `${Math.round(lap.average_heartrate)} bpm` : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
