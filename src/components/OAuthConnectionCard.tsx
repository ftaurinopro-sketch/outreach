// Shared card for providers using a real "Connect with X" OAuth redirect
// (Strava, Hevy) — one tap, no key to paste.
export default function OAuthConnectionCard({
  title,
  description,
  connected,
  externalAccountLabel,
  configured,
  startUrl,
  notConfiguredMessage,
}: {
  title: string;
  description: string;
  connected: boolean;
  externalAccountLabel?: string | null;
  configured: boolean;
  startUrl: string;
  notConfiguredMessage: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/50 backdrop-blur-2xl backdrop-saturate-150 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--foreground)]">{title}</p>
          <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">{description}</p>
        </div>
        {connected && (
          <span
            className="shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium"
            style={{ borderColor: "var(--status-good)", color: "var(--status-good)" }}
          >
            ● Collegato
          </span>
        )}
      </div>
      {connected ? (
        externalAccountLabel && <p className="mt-3 text-xs text-[var(--foreground-muted)]">{externalAccountLabel}</p>
      ) : configured ? (
        <a
          href={startUrl}
          className="mt-3 inline-block rounded-lg bg-[var(--series-blue)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
        >
          Connetti con {title}
        </a>
      ) : (
        <p className="mt-3 text-xs text-[var(--status-warning)]">{notConfiguredMessage}</p>
      )}
    </div>
  );
}
