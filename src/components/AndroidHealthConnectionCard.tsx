"use client";

import { useState } from "react";

export default function AndroidHealthConnectionCard({ connected, siteUrl }: { connected: boolean; siteUrl: string }) {
  const [showInstructions, setShowInstructions] = useState(false);
  const ingestUrl = `${siteUrl}/api/connections/android-health/ingest`;

  return (
    <div className="rounded-xl border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--foreground)]">Android (Health Connect)</p>
          <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">
            Via la app companion Athlete OS Health Sync — apri l&apos;app e accedi con lo stesso account Google di questo sito,
            nessun codice da incollare. Health Connect non ha un equivalente degli Shortcut: serve un&apos;app installata.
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
          onClick={() => setShowInstructions((v) => !v)}
          className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[var(--foreground-muted)] hover:bg-white/5"
        >
          {showInstructions ? "Nascondi istruzioni" : "Istruzioni app"}
        </button>
      </div>

      {showInstructions && (
        <div className="mt-3 space-y-2 text-xs text-[var(--foreground-muted)]">
          <p className="font-semibold text-[var(--foreground)]">App companion — stato attuale</p>
          <p>
            Il codice sorgente di un&apos;app minima (Kotlin, libreria Jetpack Health Connect) è nella cartella{" "}
            <code className="text-[var(--foreground)]">android/</code> del repository — legge peso, FC a riposo, HRV, passi e VO2
            max e li invia qui ogni giorno.
          </p>
          <ol className="list-decimal space-y-1 pl-4">
            <li>
              Apri la cartella <code className="text-[var(--foreground)]">android/</code> in Android Studio, compila e installa
              l&apos;app sul tuo telefono (serve un Mac/PC con Android Studio — non posso produrre un file .apk pronto da qui).
            </li>
            <li>Alla prima apertura, tocca &quot;Accedi con Google&quot; e scegli lo stesso account con cui entri nel sito.</li>
            <li>Concedi i permessi Salute richiesti da Health Connect.</li>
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
