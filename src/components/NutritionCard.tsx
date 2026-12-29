"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Settings2, X } from "lucide-react";
import TrendChart from "@/components/TrendChart";
import GlassCard from "@/components/GlassCard";
import CardSource from "@/components/CardSource";
import type { MacroTotals, NutritionLog, NutritionTarget } from "@/lib/nutrition/types";

const MACRO_COLORS = {
  calories: "var(--accent)",
  protein_g: "var(--metric-protein)",
  carbs_g: "var(--metric-carbs)",
  fat_g: "var(--metric-fat)",
} as const;

const MACRO_LABELS = { calories: "Calorie", protein_g: "Proteine", carbs_g: "Carboidrati", fat_g: "Grassi" } as const;
const MACRO_UNITS = { calories: " kcal", protein_g: "g", carbs_g: "g", fat_g: "g" } as const;

function ProgressRow({ macro, value, target }: { macro: keyof MacroTotals; value: number; target: number }) {
  const pct = target > 0 ? Math.min(100, (value / target) * 100) : 0;
  const over = target > 0 && value > target;
  return (
    <div>
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-medium text-[var(--foreground)]">{MACRO_LABELS[macro]}</span>
        <span className="text-[var(--foreground-muted)]">
          {Math.round(value)} / {target}
          {MACRO_UNITS[macro]}
        </span>
      </div>
      <div className="mt-1 h-2 overflow-hidden rounded-full bg-white/5">
        <div
          className="h-full rounded-full"
          style={{ width: `${pct}%`, backgroundColor: over ? "var(--status-warning)" : MACRO_COLORS[macro] }}
        />
      </div>
    </div>
  );
}

function TargetSheet({ initial, onClose }: { initial: NutritionTarget | null; onClose: () => void }) {
  const router = useRouter();
  const [protein, setProtein] = useState(String(initial?.protein_g ?? ""));
  const [carbs, setCarbs] = useState(String(initial?.carbs_g ?? ""));
  const [fat, setFat] = useState(String(initial?.fat_g ?? ""));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const p = Number(protein) || 0;
  const c = Number(carbs) || 0;
  const f = Number(fat) || 0;
  const calories = p * 4 + c * 4 + f * 9;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (p <= 0 && c <= 0 && f <= 0) {
      setError("Inserisci almeno un valore.");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/nutrition/target", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ calories, protein_g: p, carbs_g: c, fat_g: f }),
    });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Errore nel salvataggio.");
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center">
      <div className="w-full max-w-sm rounded-t-2xl border border-white/10 bg-black/50 backdrop-blur-2xl backdrop-saturate-150 p-5 pb-8 md:rounded-2xl md:pb-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--foreground)]">I tuoi target macro</h2>
          <button type="button" onClick={onClose} aria-label="Chiudi">
            <X className="h-5 w-5 text-[var(--foreground-muted)]" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          {[
            { label: "Proteine (g)", value: protein, set: setProtein },
            { label: "Carboidrati (g)", value: carbs, set: setCarbs },
            { label: "Grassi (g)", value: fat, set: setFat },
          ].map((f2) => (
            <div key={f2.label}>
              <label className="mb-1 block text-xs text-[var(--foreground-muted)]">{f2.label}</label>
              <input
                type="text"
                inputMode="numeric"
                value={f2.value}
                onChange={(e) => f2.set(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-[var(--foreground)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          ))}
          <p className="text-xs text-[var(--foreground-muted)]">Calorie calcolate: {calories} kcal</p>
          {error && <p className="text-sm text-[var(--status-critical)]">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Salvataggio…" : "Salva target"}
          </button>
        </form>
      </div>
    </div>
  );
}

function AddMealSheet({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [label, setLabel] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [carbs, setCarbs] = useState("");
  const [fat, setFat] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!label.trim()) {
      setError("Dai un nome al pasto.");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/nutrition/log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: label.trim(),
        logged_at: new Date().toISOString().slice(0, 10),
        calories: Number(calories) || 0,
        protein_g: Number(protein) || 0,
        carbs_g: Number(carbs) || 0,
        fat_g: Number(fat) || 0,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Errore nel salvataggio.");
      return;
    }
    onClose();
    router.refresh();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center">
      <div className="w-full max-w-sm rounded-t-2xl border border-white/10 bg-black/50 backdrop-blur-2xl backdrop-saturate-150 p-5 pb-8 md:rounded-2xl md:pb-5">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--foreground)]">Aggiungi pasto</h2>
          <button type="button" onClick={onClose} aria-label="Chiudi">
            <X className="h-5 w-5 text-[var(--foreground-muted)]" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="text"
            required
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Es. Pranzo, pollo e riso"
            className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <div className="grid grid-cols-2 gap-2">
            <input type="text" inputMode="numeric" value={calories} onChange={(e) => setCalories(e.target.value)} placeholder="kcal" className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--accent)] focus:outline-none" />
            <input type="text" inputMode="numeric" value={protein} onChange={(e) => setProtein(e.target.value)} placeholder="Proteine g" className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--accent)] focus:outline-none" />
            <input type="text" inputMode="numeric" value={carbs} onChange={(e) => setCarbs(e.target.value)} placeholder="Carbo g" className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--accent)] focus:outline-none" />
            <input type="text" inputMode="numeric" value={fat} onChange={(e) => setFat(e.target.value)} placeholder="Grassi g" className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--accent)] focus:outline-none" />
          </div>
          {error && <p className="text-sm text-[var(--status-critical)]">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
          >
            {loading ? "Salvataggio…" : "Salva pasto"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function NutritionCard({
  target,
  todayTotals,
  todayLogs,
  proteinTrend,
}: {
  target: NutritionTarget | null;
  todayTotals: MacroTotals;
  todayLogs: NutritionLog[];
  proteinTrend: { date: string; value: number }[];
}) {
  const router = useRouter();
  const [sheet, setSheet] = useState<"none" | "target" | "meal">("none");

  async function handleDelete(id: string) {
    await fetch(`/api/nutrition/log?id=${id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <GlassCard className="mb-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold text-[var(--foreground)]">Nutrizione — oggi</p>
        <button type="button" onClick={() => setSheet("target")} className="text-[var(--foreground-muted)]" aria-label="Imposta target">
          <Settings2 className="h-4 w-4" />
        </button>
      </div>

      {!target ? (
        <div className="mt-3">
          <p className="text-xs text-[var(--foreground-muted)]">Nessun target impostato ancora.</p>
          <button
            type="button"
            onClick={() => setSheet("target")}
            className="mt-2 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
          >
            Imposta target macro
          </button>
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          <ProgressRow macro="calories" value={todayTotals.calories} target={target.calories} />
          <ProgressRow macro="protein_g" value={todayTotals.protein_g} target={target.protein_g} />
          <ProgressRow macro="carbs_g" value={todayTotals.carbs_g} target={target.carbs_g} />
          <ProgressRow macro="fat_g" value={todayTotals.fat_g} target={target.fat_g} />
        </div>
      )}

      {proteinTrend.length >= 2 && (
        <div className="mt-4 border-t border-white/5 pt-3">
          <p className="mb-2 text-xs font-medium text-[var(--foreground-muted)]">Proteine — ultimi giorni</p>
          <TrendChart points={proteinTrend} unit="g" color="var(--metric-protein)" />
        </div>
      )}

      {todayLogs.length > 0 && (
        <div className="mt-4 space-y-1.5 border-t border-white/5 pt-3">
          {todayLogs.map((log) => (
            <div key={log.id} className="flex items-center justify-between text-xs">
              <span className="text-[var(--foreground)]">{log.label}</span>
              <span className="flex items-center gap-2 text-[var(--foreground-muted)]">
                {Math.round(log.calories)} kcal · {Math.round(log.protein_g)}g P
                <button type="button" onClick={() => handleDelete(log.id)} aria-label="Rimuovi">
                  <X className="h-3 w-3" />
                </button>
              </span>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => setSheet("meal")}
        className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-[var(--foreground-muted)] hover:bg-white/5"
      >
        <Plus className="h-3.5 w-3.5" /> Aggiungi pasto
      </button>

      {sheet === "target" && <TargetSheet initial={target} onClose={() => setSheet("none")} />}
      {sheet === "meal" && <AddMealSheet onClose={() => setSheet("none")} />}

      {target && <CardSource>target macro personale</CardSource>}
    </GlassCard>
  );
}
