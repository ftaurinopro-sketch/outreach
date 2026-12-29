"use client";

import { useState } from "react";
import Link from "next/link";
import IosHealthConnectionCard from "@/components/IosHealthConnectionCard";
import AndroidHealthConnectionCard from "@/components/AndroidHealthConnectionCard";
import ApiKeyConnectionCard from "@/components/ApiKeyConnectionCard";
import OAuthConnectionCard from "@/components/OAuthConnectionCard";

type Platform = "ios" | "android";

function StepMarker({ done, number }: { done: boolean; number: number }) {
  return (
    <div
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold"
      style={
        done
          ? { borderColor: "var(--status-good)", color: "var(--status-good)", background: "color-mix(in srgb, var(--status-good) 12%, transparent)" }
          : { borderColor: "rgba(255,255,255,0.2)", color: "var(--foreground-muted)" }
      }
    >
      {done ? "✓" : number}
    </div>
  );
}

function YesNoToggle({ value, onChange }: { value: boolean | null; onChange: (v: boolean) => void }) {
  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={() => onChange(true)}
        className="rounded-full px-3 py-1 text-xs font-semibold transition"
        style={
          value === true
            ? { background: "var(--series-blue)", color: "white" }
            : { border: "1px solid rgba(255,255,255,0.15)", color: "var(--foreground-muted)" }
        }
      >
        Sì
      </button>
      <button
        type="button"
        onClick={() => onChange(false)}
        className="rounded-full px-3 py-1 text-xs font-semibold transition"
        style={
          value === false
            ? { background: "rgba(255,255,255,0.15)", color: "var(--foreground)" }
            : { border: "1px solid rgba(255,255,255,0.15)", color: "var(--foreground-muted)" }
        }
      >
        No
      </button>
    </div>
  );
}

export default function ConnectionsOnboarding({
  initialPlatform,
  siteUrl,
  iosConnected,
  androidConnected,
  garminConnected,
  garminLastSyncedAt,
  hevyConnected,
  hevyConfigured,
  stravaConnected,
  stravaConfigured,
  stravaExternalAccountLabel,
}: {
  initialPlatform: Platform;
  siteUrl: string;
  iosConnected: boolean;
  androidConnected: boolean;
  garminConnected: boolean;
  garminLastSyncedAt: string | null;
  hevyConnected: boolean;
  hevyConfigured: boolean;
  stravaConnected: boolean;
  stravaConfigured: boolean;
  stravaExternalAccountLabel: string | null;
}) {
  const [platform, setPlatform] = useState<Platform>(initialPlatform);
  const phoneConnected = platform === "ios" ? iosConnected : androidConnected;

  const [hasWearables, setHasWearables] = useState<boolean | null>(garminConnected ? true : null);
  const [hasTrainingApps, setHasTrainingApps] = useState<boolean | null>(
    hevyConnected || stravaConnected ? true : null
  );

  return (
    <div className="mt-6 space-y-6">
      {/* Step 1 — phone health app */}
      <div className="flex gap-3">
        <StepMarker done={phoneConnected} number={1} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[var(--foreground)]">Il tuo telefono</p>
          <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">
            Da qui arrivano i dati di base: peso, battito a riposo, HRV, passi, sonno.
          </p>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => setPlatform("ios")}
              className="rounded-full px-3 py-1 text-xs font-semibold transition"
              style={
                platform === "ios"
                  ? { background: "var(--series-blue)", color: "white" }
                  : { border: "1px solid rgba(255,255,255,0.15)", color: "var(--foreground-muted)" }
              }
            >
              iPhone
            </button>
            <button
              type="button"
              onClick={() => setPlatform("android")}
              className="rounded-full px-3 py-1 text-xs font-semibold transition"
              style={
                platform === "android"
                  ? { background: "var(--series-blue)", color: "white" }
                  : { border: "1px solid rgba(255,255,255,0.15)", color: "var(--foreground-muted)" }
              }
            >
              Android
            </button>
          </div>
          <div className="mt-3">
            {platform === "ios" ? (
              <IosHealthConnectionCard connected={iosConnected} siteUrl={siteUrl} />
            ) : (
              <AndroidHealthConnectionCard connected={androidConnected} siteUrl={siteUrl} />
            )}
          </div>
        </div>
      </div>

      {/* Step 2 — wearables (optional) */}
      <div className="flex gap-3">
        <StepMarker done={hasWearables === true && garminConnected} number={2} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[var(--foreground)]">Hai dispositivi indossabili?</p>
          <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">Opzionale — Apple Watch, Garmin, ecc.</p>
          <div className="mt-2">
            <YesNoToggle value={hasWearables} onChange={setHasWearables} />
          </div>
          {hasWearables && (
            <div className="mt-3 space-y-3">
              {platform === "ios" && (
                <p className="rounded-xl border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150 p-4 text-xs text-[var(--foreground-muted)]">
                  <span className="font-semibold text-[var(--foreground)]">Apple Watch</span> — sincronizza già da solo
                  tramite l&apos;app Salute collegata al passo 1, nessun collegamento separato.
                </p>
              )}
              {platform === "android" && (
                <p className="rounded-xl border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150 p-4 text-xs text-[var(--foreground-muted)]">
                  <span className="font-semibold text-[var(--foreground)]">Orologio Wear OS / Galaxy Watch</span> —
                  sincronizza già da solo tramite Health Connect collegato al passo 1, nessun collegamento separato.
                </p>
              )}
              <ApiKeyConnectionCard
                provider="garmin"
                title="Garmin (solo per te, uso personale)"
                description="La Personal API di Garmin è per un singolo utente che legge i propri dati — genera la chiave su connect.garmin.com/app/settings/personalApiToken. Sincronizza frequenza cardiaca a riposo, HRV, sonno, passi e attività; l'invio dei programmi arriverà dopo l'approvazione della Training API business."
                connected={garminConnected}
                lastSyncedAt={garminLastSyncedAt}
                syncUrl="/api/connections/garmin/sync"
              />
            </div>
          )}
        </div>
      </div>

      {/* Step 3 — training apps (optional) */}
      <div className="flex gap-3">
        <StepMarker done={hasTrainingApps === true && (hevyConnected || stravaConnected)} number={3} />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[var(--foreground)]">Usi altre app per gli allenamenti?</p>
          <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">
            Opzionale — oggi Hevy e Strava, altre app in arrivo.
          </p>
          <div className="mt-2">
            <YesNoToggle value={hasTrainingApps} onChange={setHasTrainingApps} />
          </div>
          {hasTrainingApps && (
            <div className="mt-3 space-y-3">
              <OAuthConnectionCard
                title="Hevy"
                description="Lettura allenamenti e invio routine — un tap, nessuna chiave da incollare."
                connected={hevyConnected}
                configured={hevyConfigured}
                startUrl="/api/connections/hevy/start"
                notConfiguredMessage="Serve registrare un'app su developers.hevy.com/apps e impostare HEVY_CLIENT_ID/SECRET."
              />
              <OAuthConnectionCard
                title="Strava"
                description="Lettura attività e sonno. Strava non supporta l'invio di programmi strutturati — solo attività già svolte."
                connected={stravaConnected}
                externalAccountLabel={stravaExternalAccountLabel}
                configured={stravaConfigured}
                startUrl="/api/connections/strava/start"
                notConfiguredMessage="Serve registrare un'app su strava.com/settings/api e impostare STRAVA_CLIENT_ID/SECRET."
              />
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-3">
        <StepMarker done={phoneConnected} number={4} />
        <div className="min-w-0 flex-1 pt-0.5">
          <Link href="/" className="text-sm font-semibold text-[var(--series-blue)] hover:underline">
            Vai alla dashboard →
          </Link>
        </div>
      </div>
    </div>
  );
}
