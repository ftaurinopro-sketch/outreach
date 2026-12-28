"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy } from "lucide-react";

export default function AndroidHealthConnectionCard({ connected, siteUrl }: { connected: boolean; siteUrl: string }) {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);

  const ingestUrl = `${siteUrl}/api/connections/android-health/ingest`;

  async function handleGenerate() {
    setLoading(true);
    const res = await fetch("/api/connections/android-health/token", { method: "POST" });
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
          <p className="text-sm font-semibold text-[var(--foreground)]">Android (Health Connect)</p>
          <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">
            Via la app companion Athlete OS Health Sync — Health Connect non ha un equivalente degli Shortcut, serve un&apos;app
            installata sul telefono.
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
          {showInstructions ? "Nascondi istruzioni" : "2. Istruzioni app"}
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
          <p className="font-semibold text-[var(--foreground)]">App companion — stato attuale</p>
          <p>
            A differenza di Apple Health, Health Connect su Android non è leggibile da un&apos;automazione senza codice: serve
            un&apos;app installata. Il codice sorgente di un&apos;app minima (Kotlin, libreria Jetpack Health Connect) è nella cartella{" "}
            <code className="text-[var(--foreground)]">android/</code> del repository — legge peso, FC a riposo, HRV, passi e VO2
            max e li invia qui ogni giorno.
          </p>
          <ol className="list-decimal space-y-1 pl-4">
            <li>Genera il token qui sopra e copialo.</li>
            <li>
              Apri la cartella <code className="text-[var(--foreground)]">android/</code> in Android Studio, compila e installa
              l&apos;app sul tuo telefono (serve un Mac/PC con Android Studio — non posso produrre un file .apk pronto da qui).
            </li>
            <li>Alla prima apertura, incolla il token e concedi i permessi Salute richiesti.</li>
            <li>Tocca &quot;Sincronizza ora&quot; per il primo invio, poi lascia attiva la sincronizzazione giornaliera in background.</li>
          </ol>
          <p className="mt-1 text-[11px] text-[var(--status-warning)]">
            Prima versione: scritta senza un dispositivo/emulatore Android a disposizione per verificarla davvero. Se qualcosa non
            compila o non funziona, segnalamelo e la sistemo.
          </p>
          <p className="mt-1">
            Endpoint usato dall&apos;app: <code className="text-[var(--foreground)]">{ingestUrl}</code>
          </p>
        </div>
      )}
    </div>
  );
}
