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
            Via uno Shortcut che costruisci tu su iPhone — HealthKit non è leggibile dal web e iOS non permette di importare
            Shortcut precostruiti da file, solo costruirli a mano o condividerli da un altro iPhone.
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
          {connected ? "Rigenera token" : "1. Genera token"}
        </button>
        <button
          type="button"
          onClick={() => setShowInstructions((v) => !v)}
          className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[var(--foreground-muted)] hover:bg-white/5"
        >
          {showInstructions ? "Nascondi istruzioni" : "2. Istruzioni"}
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
        <div className="mt-3 space-y-2 text-xs text-[var(--foreground-muted)]">
          <p className="font-semibold text-[var(--foreground)]">Costruisci lo Shortcut (una volta sola)</p>
          <ol className="list-decimal space-y-1 pl-4">
            <li>Genera il token qui sopra e copialo.</li>
            <li>
              Sul tuo iPhone, apri l&apos;app <strong className="text-[var(--foreground)]">Comandi Rapidi</strong> →{" "}
              <strong className="text-[var(--foreground)]">+</strong> per un nuovo comando.
            </li>
            <li>
              Per ogni dato che vuoi inviare (peso, FC a riposo, HRV, passi, VO2 max), aggiungi un&apos;azione{" "}
              <strong className="text-[var(--foreground)]">&quot;Trova campione sanitario&quot;</strong>, scegli il tipo giusto da
              Salute (es. Massa corporea, Frequenza cardiaca a riposo, Variabilità frequenza cardiaca, Conteggio passi, VO2
              massimo) e un intervallo &quot;Oggi&quot;.
            </li>
            <li>
              Dopo ogni &quot;Trova campione sanitario&quot;, aggiungi{" "}
              <strong className="text-[var(--foreground)]">&quot;Richiedi contenuti URL&quot;</strong>: metodo{" "}
              <strong className="text-[var(--foreground)]">POST</strong>, URL{" "}
              <code className="text-[var(--foreground)]">{ingestUrl}</code>, header{" "}
              <code className="text-[var(--foreground)]">Authorization: Bearer IL_TUO_TOKEN</code> (il token del passo 1), corpo{" "}
              <strong className="text-[var(--foreground)]">JSON</strong> con i campi:
              <br />
              <code className="mt-1 block rounded bg-black/40 p-2 text-[10px]">
                {`{"metric_type":"weight_kg","value":75.2,"recorded_at":"2026-12-28"}`}
              </code>
              dove <code className="text-[var(--foreground)]">value</code> è l&apos;output del campione sanitario trovato sopra e{" "}
              <code className="text-[var(--foreground)]">recorded_at</code> la data di oggi (puoi usare l&apos;azione &quot;Data e
              ora&quot; con formato <code className="text-[var(--foreground)]">yyyy-MM-dd</code>).
            </li>
            <li>Tipi di metrica accettati: weight_kg, body_fat_pct, resting_hr, hrv_ms, sleep_hours, steps, vo2max.</li>
            <li>Esegui il comando una volta per testarlo e concedi l&apos;accesso a Salute quando richiesto.</li>
            <li>
              Per farlo girare da solo ogni mattina: app Comandi Rapidi →{" "}
              <strong className="text-[var(--foreground)]">Automazione</strong> → Crea automazione personale → Ora del giorno →
              scegli questo comando, disattivando &quot;Chiedi prima di eseguire&quot;.
            </li>
          </ol>
          <p className="mt-1 text-[11px] text-[var(--status-warning)]">
            iOS non permette di importare uno Shortcut precostruito da file (serve una firma iCloud che solo l&apos;app Comandi
            Rapidi di Apple può aggiungere) — va costruito così, sul telefono. Ci vogliono un paio di minuti per 5 dati.
          </p>
        </div>
      )}
    </div>
  );
}
