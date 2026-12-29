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
    <div className="mb-4">
      <button
        type="button"
        onClick={handleSync}
        disabled={syncing}
        className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-[var(--foreground)] hover:bg-white/5 disabled:opacity-50"
      >
        {syncing ? "Sincronizzo…" : "Sincronizza da Hevy"}
      </button>
      {error && <p className="mt-1 text-xs text-[var(--status-critical)]">{error}</p>}
    </div>
  );
}
