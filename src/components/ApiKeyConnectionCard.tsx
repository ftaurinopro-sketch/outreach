"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ApiKeyConnectionCard({
  provider,
  title,
  description,
  connected,
  lastSyncedAt,
  syncUrl,
}: {
  provider: "garmin";
  title: string;
  description: string;
  connected: boolean;
  lastSyncedAt?: string | null;
  syncUrl?: string;
}) {
  const router = useRouter();
  const [apiKey, setApiKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncResult, setSyncResult] = useState<string | null>(null);

  async function handleSync() {
    if (!syncUrl) return;
    setLoading(true);
    setError(null);
    setSyncResult(null);
    const res = await fetch(syncUrl, { method: "POST" });
    const body = await res.json().catch(() => ({}));
    setLoading(false);
    if (!res.ok) {
      setError(body.error ?? "Sincronizzazione fallita.");
      return;
    }
    setSyncResult(`Sincronizzato: ${body.metrics ?? 0} dati, ${body.activities ?? 0} attività.`);
    router.refresh();
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/connections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider, api_key: apiKey }),
    });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Errore nel salvataggio.");
      return;
    }
    setApiKey("");
    router.refresh();
  }

  async function handleDisconnect() {
    setLoading(true);
    await fetch(`/api/connections?provider=${provider}`, { method: "DELETE" });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="rounded-xl border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--foreground)]">{title}</p>
          <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">{description}</p>
        </div>
        {connected && (
          <span className="shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium" style={{ borderColor: "var(--status-good)", color: "var(--status-good)" }}>
            ● Collegato
          </span>
        )}
      </div>

      {connected ? (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {syncUrl && (
            <button
              type="button"
              onClick={handleSync}
              disabled={loading}
              className="rounded-lg bg-[var(--series-blue)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
            >
              {loading ? "Sincronizzo…" : "Sincronizza ora"}
            </button>
          )}
          <button
            type="button"
            onClick={handleDisconnect}
            disabled={loading}
            className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[var(--foreground-muted)] hover:bg-white/5 disabled:opacity-50"
          >
            Scollega
          </button>
          {lastSyncedAt && (
            <span className="text-[11px] text-[var(--foreground-muted)]">
              Ultima sincronizzazione: {new Date(lastSyncedAt).toLocaleString("it-IT")}
            </span>
          )}
        </div>
      ) : (
        <form onSubmit={handleSave} className="mt-3 flex gap-2">
          <input
            type="password"
            required
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Incolla qui la tua API key"
            className="min-w-0 flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--series-blue)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="shrink-0 rounded-lg bg-[var(--series-blue)] px-3 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "…" : "Collega"}
          </button>
        </form>
      )}
      {error && <p className="mt-2 text-xs text-[var(--status-critical)]">{error}</p>}
      {syncResult && <p className="mt-2 text-xs" style={{ color: "var(--status-good)" }}>{syncResult}</p>}
    </div>
  );
}
