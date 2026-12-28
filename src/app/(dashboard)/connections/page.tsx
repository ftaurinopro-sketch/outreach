import { createSupabaseUserClient } from "@/lib/supabase/user";
import ApiKeyConnectionCard from "@/components/ApiKeyConnectionCard";
import OAuthConnectionCard from "@/components/OAuthConnectionCard";
import AppleHealthConnectionCard from "@/components/AppleHealthConnectionCard";
import AndroidHealthConnectionCard from "@/components/AndroidHealthConnectionCard";

export default async function ConnectionsPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  const { connected: justConnected, error: oauthError } = await searchParams;
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: accounts } = await supabase
    .from("connected_accounts")
    .select("provider, status, external_account_id, last_synced_at")
    .eq("user_id", user.id);

  const byProvider = new Map((accounts ?? []).map((a) => [a.provider, a]));
  const stravaConfigured = Boolean(process.env.STRAVA_CLIENT_ID);
  const hevyConfigured = Boolean(process.env.HEVY_CLIENT_ID);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
      <h1 className="text-xl font-semibold text-[var(--foreground)]">Connessioni</h1>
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

      <div className="mt-6 space-y-4">
        <AppleHealthConnectionCard connected={byProvider.get("apple_health")?.status === "connected"} siteUrl={siteUrl} />
        <AndroidHealthConnectionCard connected={byProvider.get("android_health")?.status === "connected"} siteUrl={siteUrl} />

        <ApiKeyConnectionCard
          provider="garmin"
          title="Garmin (solo per te, uso personale)"
          description="La Personal API di Garmin è per un singolo utente che legge i propri dati — genera la chiave su connect.garmin.com/app/settings/personalApiToken. Sincronizza frequenza cardiaca a riposo, HRV, sonno, passi e attività; l'invio dei programmi arriverà dopo l'approvazione della Training API business."
          connected={byProvider.get("garmin")?.status === "connected"}
          lastSyncedAt={byProvider.get("garmin")?.last_synced_at ?? null}
          syncUrl="/api/connections/garmin/sync"
        />

        <OAuthConnectionCard
          title="Hevy"
          description="Lettura allenamenti e invio routine — un tap, nessuna chiave da incollare."
          connected={byProvider.get("hevy")?.status === "connected"}
          configured={hevyConfigured}
          startUrl="/api/connections/hevy/start"
          notConfiguredMessage="Serve registrare un'app su developers.hevy.com/apps e impostare HEVY_CLIENT_ID/SECRET."
        />

        <OAuthConnectionCard
          title="Strava"
          description="Lettura attività e sonno. Strava non supporta l'invio di programmi strutturati — solo attività già svolte."
          connected={byProvider.get("strava")?.status === "connected"}
          externalAccountLabel={
            byProvider.get("strava")?.external_account_id
              ? `Atleta Strava #${byProvider.get("strava")?.external_account_id}`
              : null
          }
          configured={stravaConfigured}
          startUrl="/api/connections/strava/start"
          notConfiguredMessage="Serve registrare un'app su strava.com/settings/api e impostare STRAVA_CLIENT_ID/SECRET."
        />
      </div>
    </div>
  );
}
