"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { METRIC_LABELS, METRIC_UNITS, type MetricType } from "@/lib/bodyMetrics/types";

const QUICK_METRICS: MetricType[] = ["weight_kg", "body_fat_pct", "resting_hr", "hrv_ms", "sleep_hours", "steps"];

export default function AddMetricSheet() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [metricType, setMetricType] = useState<MetricType>("weight_kg");
  const [value, setValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const numeric = Number(value.replace(",", "."));
    if (!Number.isFinite(numeric)) {
      setError("Inserisci un numero valido.");
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/body-metrics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        metric_type: metricType,
        value: numeric,
        recorded_at: new Date().toISOString().slice(0, 10),
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(body.error ?? "Errore nel salvataggio.");
      return;
    }
    setValue("");
    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-20 right-4 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--series-blue)] text-white shadow-lg shadow-black/40 md:bottom-6 md:right-6"
        aria-label="Aggiungi misurazione"
      >
        <Plus className="h-6 w-6" strokeWidth={2.5} />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 md:items-center">
          <div className="w-full max-w-sm rounded-t-2xl border border-white/10 bg-black/50 backdrop-blur-2xl backdrop-saturate-150 p-5 pb-8 md:rounded-2xl md:pb-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--foreground)]">Aggiungi misurazione</h2>
              <button type="button" onClick={() => setOpen(false)} aria-label="Chiudi">
                <X className="h-5 w-5 text-[var(--foreground-muted)]" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                {QUICK_METRICS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMetricType(m)}
                    className="rounded-lg border px-2 py-2 text-xs font-medium"
                    style={{
                      borderColor: metricType === m ? "var(--series-blue)" : "rgba(255,255,255,0.1)",
                      color: metricType === m ? "var(--foreground)" : "var(--foreground-muted)",
                      backgroundColor: metricType === m ? "var(--surface-raised)" : "transparent",
                    }}
                  >
                    {METRIC_LABELS[m]}
                  </button>
                ))}
              </div>

              <div className="relative">
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={`Valore (${METRIC_UNITS[metricType] || "numero"})`}
                  className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 pr-14 text-sm text-[var(--foreground)] placeholder:text-[var(--foreground-muted)] focus:border-[var(--series-blue)] focus:outline-none"
                />
                {METRIC_UNITS[metricType] && (
                  <span className="absolute inset-y-0 right-3 flex items-center text-xs text-[var(--foreground-muted)]">
                    {METRIC_UNITS[metricType]}
                  </span>
                )}
              </div>

              {error && <p className="text-sm text-[var(--status-critical)]">{error}</p>}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-[var(--series-blue)] px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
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
