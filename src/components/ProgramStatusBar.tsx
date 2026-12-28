"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";

const STATUSES = [
  { value: "draft", label: "Bozza" },
  { value: "active", label: "Attivo" },
  { value: "archived", label: "Archiviato" },
];

export default function ProgramStatusBar({ programId, status }: { programId: string; status: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleStatusChange(next: string) {
    setLoading(true);
    await fetch(`/api/programs/${programId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setLoading(false);
    router.refresh();
  }

  async function handleDelete() {
    if (!window.confirm("Eliminare questo programma? Non si può annullare.")) return;
    setLoading(true);
    await fetch(`/api/programs/${programId}`, { method: "DELETE" });
    router.push("/programs");
    router.refresh();
  }

  return (
    <div className="mb-5 flex items-center justify-between gap-2">
      <select
        value={status}
        disabled={loading}
        onChange={(e) => handleStatusChange(e.target.value)}
        className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-[var(--foreground)]"
      >
        {STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={handleDelete}
        disabled={loading}
        className="flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium"
        style={{ borderColor: "var(--status-critical)", color: "var(--status-critical)" }}
      >
        <Trash2 className="h-3.5 w-3.5" /> Elimina
      </button>
    </div>
  );
}
