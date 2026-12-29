"use client";

import { useState } from "react";
import Link from "next/link";

export default function PushPanel({ programId, connectedProviders }: { programId: string; connectedProviders: string[] }) {
  const [loading, setLoading] = useState<"hevy" | null>(null);
  const [result, setResult] = useState<{ ok: boolean; summary: string } | null>(null);

  async function handlePush(provider: "hevy") {
    setLoading(provider);
    setResult(null);
    const res = await fetch(`/api/programs/${programId}/push`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ provider }),
    });
    const body = await res.json().catch(() => ({}));
    setLoading(null);
    setResult({ ok: res.ok && body.ok, summary: body.summary ?? body.error ?? "Errore sconosciuto" });
  }

  const hevyConnected = connectedProviders.includes("hevy");

  return (
    <div className="mb-5 rounded-xl border border-white/10 bg-black/50 backdrop-blur-2xl backdrop-saturate-150 p-4">
      <p className="mb-3 text-sm font-medium text-[var(--foreground)]">Invia il programma</p>
      <div className="flex flex-wrap gap-2">
        {hevyConnected ? (
          <button
            type="button"
            onClick={() => handlePush("hevy")}
            disabled={loading === "hevy"}
            className="rounded-lg bg-[var(--series-blue)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {loading === "hevy" ? "Invio…" : "Invia a Hevy"}
          </button>
        ) : (
          <Link
            href="/connections"
            className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[var(--foreground-muted)] hover:bg-white/5"
          >
            Collega Hevy per inviarlo
          </Link>
        )}
        <span
          className="rounded-lg border px-3 py-1.5 text-xs font-medium"
          style={{ borderColor: "rgba(255,255,255,0.1)", color: "var(--foreground-muted)" }}
        >
          Garmin — in attesa di approvazione
        </span>
      </div>

      {result && (
        <p className="mt-3 text-xs" style={{ color: result.ok ? "var(--status-good)" : "var(--status-critical)" }}>
          {result.summary}
        </p>
      )}

      <p className="mt-2 text-[11px] text-[var(--foreground-muted)]">
        Integrazione Hevy non ufficiale, mai verificata su un account reale — se un esercizio non viene trovato nella
        libreria Hevy, verrà segnalato qui e andrà aggiunto a mano.
      </p>
    </div>
  );
}
