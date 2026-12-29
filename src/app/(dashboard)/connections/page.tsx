import { headers } from "next/headers";
import { createSupabaseUserClient, getCurrentUser } from "@/lib/supabase/user";
import ConnectionsOnboarding from "@/components/ConnectionsOnboarding";
import ConnectedDevicesSummary, { DEVICE_ICONS } from "@/components/ConnectedDevicesSummary";

// Best-effort device guess from the User-Agent, just to preselect the right
// tab in step 1 — the user can switch it manually, so a wrong guess (e.g.
// testing from a desktop browser) costs nothing.
function detectPlatform(userAgent: string): "ios" | "android" {
  return /android/i.test(userAgent) ? "android" : "ios";
}

export default async function ConnectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  const { connected: justConnected, error: oauthError } = await searchParams;
  const supabase = await createSupabaseUserClient();
  const user = await getCurrentUser();
  if (!user) return null;

  const { data: accounts } = await supabase
    .from("connected_accounts")
    .select("provider, status, external_account_id, last_synced_at")
    .eq("user_id", user.id);

  const byProvider = new Map((accounts ?? []).map((a) => [a.provider, a]));
  const stravaConfigured = Boolean(process.env.STRAVA_CLIENT_ID);
  const hevyConfigured = Boolean(process.env.HEVY_CLIENT_ID);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  const userAgent = (await headers()).get("user-agent") ?? "";

  return (
    <div className="mx-auto max-w-5xl px-5 py-5 lg:px-8 lg:py-6">
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)] lg:text-3xl">Connessioni</h1>
      <p className="mt-1 text-sm text-[var(--foreground-muted)]">
        Collega i tuoi dispositivi e app: i dati arrivano in automatico sulla home.
      </p>

      {justConnected === "strava" && (
        <p className="mt-4 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: "var(--status-good)", color: "var(--status-good)" }}>
          Strava collegato correttamente.
        </p>
      )}
      {oauthError === "strava_not_configured" && (
        <p className="mt-4 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: "var(--status-warning)", color: "var(--status-warning)" }}>
          Strava non è ancora configurato (mancano STRAVA_CLIENT_ID/SECRET).
        </p>
      )}
      {oauthError === "strava_denied" && (
        <p className="mt-4 rounded-lg border px-3 py-2 text-sm" style={{ borderColor: "var(--status-critical)", color: "var(--status-critical)" }}>
          Autorizzazione Strava annullata o non riuscita.
        </p>
      )}

      <div className="mt-5">
        <ConnectedDevicesSummary
          devices={[
            { key: "hevy", label: "Hevy", icon: DEVICE_ICONS.Dumbbell, connected: byProvider.get("hevy")?.status === "connected", lastSyncedAt: byProvider.get("hevy")?.last_synced_at ?? null },
            { key: "strava", label: "Strava", icon: DEVICE_ICONS.Activity, connected: byProvider.get("strava")?.status === "connected", lastSyncedAt: byProvider.get("strava")?.last_synced_at ?? null },
            { key: "garmin", label: "Garmin", icon: DEVICE_ICONS.Watch, connected: byProvider.get("garmin")?.status === "connected", lastSyncedAt: byProvider.get("garmin")?.last_synced_at ?? null },
            { key: "ios_health", label: "iPhone (Salute)", icon: DEVICE_ICONS.Smartphone, connected: byProvider.get("ios_health")?.status === "connected", lastSyncedAt: byProvider.get("ios_health")?.last_synced_at ?? null },
            { key: "android_health", label: "Android Health", icon: DEVICE_ICONS.Smartphone, connected: byProvider.get("android_health")?.status === "connected", lastSyncedAt: byProvider.get("android_health")?.last_synced_at ?? null },
          ]}
        />
      </div>

      <ConnectionsOnboarding
        initialPlatform={detectPlatform(userAgent)}
        siteUrl={siteUrl}
        iosConnected={byProvider.get("ios_health")?.status === "connected"}
        androidConnected={byProvider.get("android_health")?.status === "connected"}
        garminConnected={byProvider.get("garmin")?.status === "connected"}
        garminLastSyncedAt={byProvider.get("garmin")?.last_synced_at ?? null}
        hevyConnected={byProvider.get("hevy")?.status === "connected"}
        hevyConfigured={hevyConfigured}
        stravaConnected={byProvider.get("strava")?.status === "connected"}
        stravaConfigured={stravaConfigured}
        stravaExternalAccountLabel={
          byProvider.get("strava")?.external_account_id
            ? `Atleta Strava #${byProvider.get("strava")?.external_account_id}`
            : null
        }
      />
    </div>
  );
}
