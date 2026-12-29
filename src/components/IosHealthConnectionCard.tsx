"use client";

import { useState } from "react";

export default function IosHealthConnectionCard({ connected, siteUrl }: { connected: boolean; siteUrl: string }) {
  const [showInstructions, setShowInstructions] = useState(false);
  const ingestUrl = `${siteUrl}/api/connections/ios-health/ingest`;

  return (
    <div className="rounded-xl border border-white/10 bg-black/50 backdrop-blur-2xl backdrop-saturate-150 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[var(--foreground)]">iPhone / Apple Watch (Salute)</p>
          <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">
            Via la app companion Athlete OS Health Sync — si collega direttamente a HealthKit (l&apos;app Salute), niente
            Shortcut da costruire a mano: apri l&apos;app, accedi con lo stesso account Google di questo sito e concedi
            l&apos;accesso a Salute.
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
            Il codice sorgente di un&apos;app nativa (Swift/SwiftUI, framework HealthKit) è nella cartella{" "}
            <code className="text-[var(--foreground)]">ios/</code> del repository — legge peso, massa grassa, FC a riposo,
            HRV, passi e VO2 max direttamente dall&apos;app Salute e li invia qui una volta al giorno in background.
          </p>
          <ol className="list-decimal space-y-1 pl-4">
            <li>
              Apri <code className="text-[var(--foreground)]">ios/AthleteOSHealthSync</code> in Xcode (Mac richiesto), collega
              il tuo iPhone o usa il tuo iPhone reale (HealthKit non ha dati veri nel Simulatore), imposta il tuo Apple ID
              come Team nelle impostazioni di firma e installa l&apos;app.
            </li>
            <li>Alla prima apertura, tocca &quot;Accedi con Google&quot; e scegli lo stesso account con cui entri nel sito.</li>
            <li>Concedi i permessi Salute richiesti quando l&apos;app li chiede.</li>
            <li>Tocca &quot;Sincronizza ora&quot; per il primo invio, poi lascia attiva la sincronizzazione in background.</li>
          </ol>
          <p className="mt-1 text-[11px] text-[var(--status-warning)]">
            Prima versione: scritta senza un iPhone fisico a disposizione per verificarla davvero (HealthKit non espone dati
            reali nel Simulatore). Se qualcosa non compila o non funziona in Xcode, segnalamelo e la sistemo.
          </p>
          <p className="mt-1">
            Endpoint usato dall&apos;app: <code className="text-[var(--foreground)]">{ingestUrl}</code>
          </p>
        </div>
      )}
    </div>
  );
}
