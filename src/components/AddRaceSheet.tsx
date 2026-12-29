"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { DISCIPLINES, RACE_TYPE_LABELS, parseTimeToSeconds } from "@/lib/races/types";

type Athlete = { id: string; email: string };

export default function AddRaceSheet({
  currentUserId,
  athletes,
  variant = "default",
}: {
  currentUserId: string;
  athletes: Athlete[];
  variant?: "default" | "required";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [discipline, setDiscipline] = useState<(typeof DISCIPLINES)[number]>("marathon");
  const [raceDate, setRaceDate] = useState("");
  const [goalTime, setGoalTime] = useState("");
  const [ownerId, setOwnerId] = useState(currentUserId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const goalTimeSeconds = goalTime.trim() ? parseTimeToSeconds(goalTime.trim()) : null;
    if (goalTime.trim() && goalTimeSeconds === null) {
      setError("Formato tempo non valido — usa mm:ss o h:mm:ss.");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/races", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ownerId, name, discipline, raceDate, goalTimeSeconds }),
    });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Errore nel salvataggio.");
      return;
    }
    setName("");
    setRaceDate("");
    setGoalTime("");
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      {variant === "required" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mb-4 flex w-full items-center gap-3 rounded-[var(--card-radius)] border p-4 text-left transition-colors hover:bg-white/5"
          style={{ borderColor: "var(--accent)", backgroundColor: "rgba(107,147,255,0.1)" }}
        >
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full" style={{ backgroundColor: "var(--accent)" }}>
            <Plus className="h-5 w-5 text-white" />
          </span>
          <span>
            <span className="block text-sm font-semibold text-[var(--foreground)]">Imposta la tua prossima gara</span>
            <span className="block text-xs text-[var(--foreground-muted)]">
              Serve per calcolare fase, countdown e timeline stagionale — obbligatorio per usare l&apos;app al meglio.
            </span>
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mb-5 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-white/15 py-3 text-sm font-medium text-[var(--foreground-muted)] hover:bg-white/5"
        >
          <Plus className="h-4 w-4" /> Aggiungi gara
        </button>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center">
          <div className="w-full max-w-sm rounded-t-2xl border border-white/10 bg-black/50 backdrop-blur-2xl backdrop-saturate-150 p-5 pb-8 md:rounded-2xl md:pb-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--foreground)]">Aggiungi gara</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Chiudi">
                <X className="h-5 w-5 text-[var(--foreground-muted)]" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nome gara (es. Maratona di Berlino)"
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--accent)] focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={discipline}
                  onChange={(e) => setDiscipline(e.target.value as (typeof DISCIPLINES)[number])}
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                >
                  {DISCIPLINES.map((d) => (
                    <option key={d} value={d}>
                      {RACE_TYPE_LABELS[d]}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  required
                  value={raceDate}
                  onChange={(e) => setRaceDate(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <input
                type="text"
                value={goalTime}
                onChange={(e) => setGoalTime(e.target.value)}
                placeholder="Obiettivo (es. 1:22:00) — opzionale"
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--accent)] focus:outline-none"
              />

              {athletes.length > 0 && (
                <select
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value={currentUserId}>Per me stesso</option>
                  {athletes.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.email}
                    </option>
                  ))}
                </select>
              )}

              {error && <p className="text-sm text-[var(--status-critical)]">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {loading ? "Salvataggio…" : "Salva"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
