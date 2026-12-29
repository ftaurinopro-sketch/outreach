"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { emptyDay, emptyExercise, type ProgramDraft } from "@/lib/programs/types";

type Athlete = { id: string; email: string };

export default function ProgramBuilder({
  mode,
  programId,
  initialDraft,
  initialOwnerId,
  athletes,
  currentUserId,
}: {
  mode: "create" | "edit";
  programId?: string;
  initialDraft: ProgramDraft;
  initialOwnerId?: string;
  athletes?: Athlete[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<ProgramDraft>(initialDraft);
  const [ownerId, setOwnerId] = useState(initialOwnerId ?? currentUserId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateDay(dayIndex: number, patch: Partial<ProgramDraft["days"][number]>) {
    setDraft((d) => ({
      ...d,
      days: d.days.map((day, i) => (i === dayIndex ? { ...day, ...patch } : day)),
    }));
  }

  function updateExercise(dayIndex: number, exIndex: number, patch: Partial<ProgramDraft["days"][number]["exercises"][number]>) {
    setDraft((d) => ({
      ...d,
      days: d.days.map((day, i) =>
        i === dayIndex
          ? { ...day, exercises: day.exercises.map((ex, j) => (j === exIndex ? { ...ex, ...patch } : ex)) }
          : day
      ),
    }));
  }

  function addDay() {
    const last = draft.days[draft.days.length - 1];
    setDraft((d) => ({ ...d, days: [...d.days, emptyDay(last?.weekNumber ?? 1, (last?.dayNumber ?? 0) + 1)] }));
  }

  function removeDay(dayIndex: number) {
    setDraft((d) => ({ ...d, days: d.days.filter((_, i) => i !== dayIndex) }));
  }

  function addExercise(dayIndex: number) {
    setDraft((d) => ({
      ...d,
      days: d.days.map((day, i) => (i === dayIndex ? { ...day, exercises: [...day.exercises, emptyExercise()] } : day)),
    }));
  }

  function removeExercise(dayIndex: number, exIndex: number) {
    setDraft((d) => ({
      ...d,
      days: d.days.map((day, i) => (i === dayIndex ? { ...day, exercises: day.exercises.filter((_, j) => j !== exIndex) } : day)),
    }));
  }

  async function handleSubmit() {
    if (!draft.title.trim()) {
      setError("Dai un titolo al programma.");
      return;
    }
    setLoading(true);
    setError(null);

    const body = {
      title: draft.title,
      description: draft.description,
      source: "manual" as const,
      ownerId: athletes ? ownerId : undefined,
      days: draft.days,
    };

    const res = await fetch(mode === "create" ? "/api/programs" : `/api/programs/${programId}`, {
      method: mode === "create" ? "POST" : "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    setLoading(false);
    if (!res.ok) {
      const resBody = await res.json().catch(() => ({}));
      setError(resBody.error ?? "Errore nel salvataggio.");
      return;
    }

    const result = mode === "create" ? await res.json() : { id: programId };
    router.push(`/programs/${result.id}`);
    router.refresh();
  }

  return (
    <div className="space-y-5 pb-28">
      <div className="space-y-3">
        <input
          value={draft.title}
          onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
          placeholder="Titolo del programma"
          className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm font-medium text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--series-blue)] focus:outline-none"
        />
        <textarea
          value={draft.description}
          onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
          placeholder="Descrizione (opzionale)"
          rows={2}
          className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--series-blue)] focus:outline-none"
        />
        {athletes && athletes.length > 0 && (
          <select
            value={ownerId}
            onChange={(e) => setOwnerId(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-[var(--foreground)] focus:border-[var(--series-blue)] focus:outline-none"
          >
            <option value={currentUserId}>Per me stesso</option>
            {athletes.map((a) => (
              <option key={a.id} value={a.id}>
                {a.email}
              </option>
            ))}
          </select>
        )}
      </div>

      {draft.days.map((day, dayIndex) => (
        <div key={dayIndex} className="rounded-xl border border-white/10 bg-black/50 backdrop-blur-2xl backdrop-saturate-150 p-4">
          <div className="mb-3 flex items-center gap-2">
            <input
              type="number"
              min={1}
              value={day.weekNumber}
              onChange={(e) => updateDay(dayIndex, { weekNumber: Number(e.target.value) || 1 })}
              className="w-16 rounded-md border border-white/10 bg-white/5 px-2 py-1.5 text-xs text-[var(--foreground)]"
              aria-label="Settimana"
            />
            <span className="text-xs text-[var(--foreground-muted)]">sett.</span>
            <input
              type="number"
              min={1}
              value={day.dayNumber}
              onChange={(e) => updateDay(dayIndex, { dayNumber: Number(e.target.value) || 1 })}
              className="w-16 rounded-md border border-white/10 bg-white/5 px-2 py-1.5 text-xs text-[var(--foreground)]"
              aria-label="Giorno"
            />
            <span className="text-xs text-[var(--foreground-muted)]">giorno</span>
            <input
              value={day.label}
              onChange={(e) => updateDay(dayIndex, { label: e.target.value })}
              placeholder="es. Push, Leg day…"
              className="min-w-0 flex-1 rounded-md border border-white/10 bg-white/5 px-2 py-1.5 text-xs text-[var(--foreground)] placeholder:text-[var(--foreground-muted)]"
            />
            <button type="button" onClick={() => removeDay(dayIndex)} aria-label="Rimuovi giorno" className="shrink-0">
              <Trash2 className="h-4 w-4 text-[var(--status-critical)]" />
            </button>
          </div>

          <div className="space-y-2">
            {day.exercises.map((ex, exIndex) => (
              <div key={exIndex} className="rounded-lg border border-white/5 bg-white/5 p-2.5">
                <div className="flex items-center gap-2">
                  <input
                    value={ex.name}
                    onChange={(e) => updateExercise(dayIndex, exIndex, { name: e.target.value })}
                    placeholder="Esercizio"
                    className="min-w-0 flex-1 bg-transparent text-sm font-medium text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:outline-none"
                  />
                  <button type="button" onClick={() => removeExercise(dayIndex, exIndex)} aria-label="Rimuovi esercizio" className="shrink-0">
                    <Trash2 className="h-3.5 w-3.5 text-[var(--foreground-muted)]" />
                  </button>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    min={0}
                    value={ex.sets}
                    onChange={(e) => updateExercise(dayIndex, exIndex, { sets: Number(e.target.value) || 0 })}
                    placeholder="Serie"
                    className="w-full rounded-md border border-white/10 bg-black/20 px-2 py-1.5 text-xs text-[var(--foreground)]"
                  />
                  <input
                    value={ex.reps}
                    onChange={(e) => updateExercise(dayIndex, exIndex, { reps: e.target.value })}
                    placeholder="Reps (8-12)"
                    className="w-full rounded-md border border-white/10 bg-black/20 px-2 py-1.5 text-xs text-[var(--foreground)]"
                  />
                  <input
                    type="number"
                    min={0}
                    value={ex.restSeconds}
                    onChange={(e) => updateExercise(dayIndex, exIndex, { restSeconds: Number(e.target.value) || 0 })}
                    placeholder="Riposo (s)"
                    className="w-full rounded-md border border-white/10 bg-black/20 px-2 py-1.5 text-xs text-[var(--foreground)]"
                  />
                </div>
                <input
                  value={ex.notes}
                  onChange={(e) => updateExercise(dayIndex, exIndex, { notes: e.target.value })}
                  placeholder="Note (tempo, RPE, cue…)"
                  className="mt-2 w-full rounded-md border border-white/10 bg-black/20 px-2 py-1.5 text-xs text-[var(--foreground)] placeholder:text-[var(--foreground-muted)]"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => addExercise(dayIndex)}
            className="mt-2 flex items-center gap-1 text-xs font-medium text-[var(--series-blue)]"
          >
            <Plus className="h-3.5 w-3.5" /> Aggiungi esercizio
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={addDay}
        className="w-full rounded-xl border border-dashed border-white/20 py-3 text-sm font-medium text-[var(--foreground-muted)] hover:border-[var(--series-blue)] hover:text-[var(--foreground)]"
      >
        + Aggiungi giorno
      </button>

      {error && <p className="text-sm text-[var(--status-critical)]">{error}</p>}

      <div className="fixed inset-x-0 bottom-16 z-20 border-t border-white/10 bg-[var(--background)]/95 px-4 py-3 backdrop-blur md:bottom-0 md:left-60">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={loading}
          className="mx-auto block w-full max-w-2xl rounded-lg bg-[var(--series-blue)] px-4 py-3 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
        >
          {loading ? "Salvataggio…" : mode === "create" ? "Crea programma" : "Salva modifiche"}
        </button>
      </div>
    </div>
  );
}
