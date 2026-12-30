"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { KIND_LABELS, KIND_COLORS, type CoachNoteKind } from "@/lib/coach/types";

const KINDS: CoachNoteKind[] = ["goal", "plan", "note", "injury"];

export default function AddCoachNoteSheet() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<CoachNoteKind>("goal");
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const res = await fetch("/api/coach-notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, text }),
    });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Errore nel salvataggio.");
      return;
    }
    setText("");
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-24 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-lg shadow-black/40 md:right-6 md:bottom-6"
        aria-label="Aggiungi nota"
      >
        <Plus className="h-6 w-6" strokeWidth={2.5} />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center">
          <div className="w-full max-w-sm rounded-t-2xl border border-white/10 bg-black/50 backdrop-blur-2xl backdrop-saturate-150 p-5 pb-8 md:rounded-2xl md:pb-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--foreground)]">Nuova nota</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Chiudi">
                <X className="h-5 w-5 text-[var(--foreground-muted)]" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-4 gap-2">
                {KINDS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKind(k)}
                    className="rounded-lg border px-2 py-2 text-xs font-medium"
                    style={{
                      borderColor: kind === k ? KIND_COLORS[k] : "rgba(255,255,255,0.1)",
                      color: kind === k ? KIND_COLORS[k] : "var(--foreground-muted)",
                      backgroundColor: kind === k ? "var(--surface-raised)" : "transparent",
                    }}
                  >
                    {KIND_LABELS[k]}
                  </button>
                ))}
              </div>

              <textarea
                required
                maxLength={280}
                rows={3}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Cosa vuoi ricordare?"
                className="w-full resize-none rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--accent)] focus:outline-none"
              />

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
