"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy } from "lucide-react";

export default function AppleHealthConnectionCard({ connected, siteUrl }: { connected: boolean; siteUrl: string }) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  const ingestUrl = `${siteUrl}/api/connections/apple-health/ingest`;

  async function handleGenerate() {
    setLoading(true);
    const res = await fetch("/api/connections/apple-health/token", { method: "POST" });
    setLoading(false);
    if (res.ok) {
      const body = await res.json();
      setToken(body.token);
      setShowInstructions(true);
      router.refresh();
    }
  }

  function handleCopy() {
    if (!token) return;
    navigator.clipboard.writeText(token);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="rounded-xl border border-white/10 bg-[var(--surface)] p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--foreground)]">Apple Watch / Apple Health</p>
          <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">
            Via un Apple Shortcut sul tuo iPhone — HealthKit non è leggibile dal web, questa è l&apos;unica via senza app nativa.
          </p>
        </div>
        {connected && (
          <span className="shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium" style={{ borderColor: "var(--status-good)", color: "var(--status-good)" }}>
            ● Collegato
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleGenerate}
          disabled={loading}
          className="rounded-lg bg-[var(--series-blue)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {connected ? "Rigenera token" : "Genera token"}
        </button>
        <button
          type="button"
          onClick={() => setShowInstructions((v) => !v)}
          className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[var(--foreground-muted)] hover:bg-white/5"
        >
          {showInstructions ? "Nascondi istruzioni" : "Istruzioni Shortcut"}
        </button>
      </div>

      {token && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3 py-2">
          <code className="flex-1 truncate text-xs text-[var(--foreground)]">{token}</code>
          <button type="button" onClick={handleCopy} aria-label="Copia token">
            {copied ? <Check className="h-4 w-4 text-[var(--status-good)]" /> : <Copy className="h-4 w-4 text-[var(--foreground-muted)]" />}
          </button>
        </div>
      )}
      {token && (
        <p className="mt-1 text-[11px] text-[var(--status-warning)]">
          Salvalo ora: non verrà più mostrato. Rigenerandolo, il vecchio smette di funzionare.
        </p>
      )}

      {showInstructions && (
        <ol className="mt-3 list-decimal space-y-2 pl-4 text-xs text-[var(--foreground-muted)]">
          <li>Sul tuo iPhone, apri l&apos;app <strong className="text-[var(--foreground)]">Comandi Rapidi</strong> → nuovo comando.</li>
          <li>Aggiungi un&apos;azione <strong className="text-[var(--foreground)]">&quot;Trova campione sanitario&quot;</strong> per ogni dato (peso, FC a riposo, HRV, sonno, passi…).</li>
          <li>
            Aggiungi <strong className="text-[var(--foreground)]">&quot;Richiedi contenuti URL&quot;</strong>: metodo POST, URL{" "}
            <code className="text-[var(--foreground)]">{ingestUrl}</code>, header <code className="text-[var(--foreground)]">Authorization: Bearer IL_TUO_TOKEN</code>, corpo JSON:
            <br />
            <code className="mt-1 block rounded bg-black/40 p-2 text-[10px]">
              {`{"metrics":[{"metric_type":"weight_kg","value":75.2,"recorded_at":"2026-12-28"}]}`}
            </code>
          </li>
          <li>Tipi di metrica accettati: weight_kg, body_fat_pct, resting_hr, hrv_ms, sleep_hours, steps, vo2max.</li>
          <li>
            Crea un&apos;<strong className="text-[var(--foreground)]">Automazione</strong> (app Comandi Rapidi → Automazione) che esegua questo comando ogni mattina.
          </li>
        </ol>
      )}
    </div>
  );
}
