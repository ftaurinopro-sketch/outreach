import { createSupabaseUserClient } from "@/lib/supabase/user";
import ApiKeyConnectionCard from "@/components/ApiKeyConnectionCard";
import AppleHealthConnectionCard from "@/components/AppleHealthConnectionCard";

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
    .select("provider, status, external_account_id")
    .eq("user_id", user.id);

  const byProvider = new Map((accounts ?? []).map((a) => [a.provider, a]));
  const stravaConfigured = Boolean(process.env.STRAVA_CLIENT_ID);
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
        <ApiKeyConnectionCard
          provider="hevy"
          title="Hevy"
          description="Settings → Developer su hevy.com (richiede Hevy Pro). Permette lettura allenamenti e invio routine."
          connected={byProvider.get("hevy")?.status === "connected"}
        />

        <ApiKeyConnectionCard
          provider="garmin"
          title="Garmin (personal API key)"
          description="Per ora solo lettura dei tuoi dati (recovery, sonno, attività). L'invio automatico dei programmi arriverà dopo l'approvazione della Training API business."
          connected={byProvider.get("garmin")?.status === "connected"}
        />

        {/* Strava: plain links to GET routes that redirect — no client state needed */}
        <div className="rounded-xl border border-white/10 bg-[var(--surface)] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[var(--foreground)]">Strava</p>
              <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">
                Lettura attività e sonno. Strava non supporta l&apos;invio di programmi strutturati — solo attività già svolte.
              </p>
            </div>
            {byProvider.get("strava")?.status === "connected" && (
              <span className="shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium" style={{ borderColor: "var(--status-good)", color: "var(--status-good)" }}>
                ● Collegato
              </span>
            )}
          </div>
          {byProvider.get("strava")?.status === "connected" ? (
            <p className="mt-3 text-xs text-[var(--foreground-muted)]">Atleta Strava #{byProvider.get("strava")?.external_account_id}</p>
          ) : stravaConfigured ? (
            <a
              href="/api/connections/strava/start"
              className="mt-3 inline-block rounded-lg bg-[var(--series-blue)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
            >
              Connetti con Strava
            </a>
          ) : (
            <p className="mt-3 text-xs text-[var(--status-warning)]">
              Serve registrare un&apos;app su strava.com/settings/api e impostare STRAVA_CLIENT_ID/SECRET.
            </p>
          )}
        </div>

        <AppleHealthConnectionCard connected={byProvider.get("apple_health")?.status === "connected"} siteUrl={siteUrl} />
      </div>
    </div>
  );
}
