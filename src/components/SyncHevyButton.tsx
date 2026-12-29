"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function SyncHevyButton() {
  const router = useRouter();
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSync() {
    setSyncing(true);
    setError(null);
    const res = await fetch("/api/connections/hevy/sync", { method: "POST" });
    setSyncing(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Errore nella sincronizzazione.");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleSync}
        disabled={syncing}
        className="rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(51,140,237,0.6)] transition hover:opacity-90 disabled:opacity-50"
        style={{ background: "linear-gradient(135deg, #5fa7f2, var(--series-blue))" }}
      >
        {syncing ? "Sincronizzo…" : "Sincronizza da Hevy"}
      </button>
      {error && <p className="mt-1 text-xs text-[var(--status-critical)]">{error}</p>}
    </div>
  );
}
