import Sparkline from "@/components/Sparkline";

function formatValue(value: number): string {
  if (Math.abs(value) >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

export default function StatTile({
  label,
  value,
  unit,
  delta,
  goodDirection = "up",
  sparklineValues,
  color = "var(--series-blue)",
}: {
  label: string;
  value: number | null;
  unit: string;
  delta?: number | null;
  goodDirection?: "up" | "down";
  sparklineValues?: number[];
  color?: string;
}) {
  const hasDelta = typeof delta === "number" && delta !== 0;
  const isUp = (delta ?? 0) > 0;
  const isGood = hasDelta ? (goodDirection === "up" ? isUp : !isUp) : null;

  return (
    <div className="rounded-xl border border-white/10 bg-black/50 backdrop-blur-2xl backdrop-saturate-150 p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-[var(--foreground-muted)]">{label}</p>
        {sparklineValues && sparklineValues.length >= 2 && <Sparkline values={sparklineValues} color={color} />}
      </div>
      {value === null ? (
        <p className="mt-2 text-sm text-[var(--foreground-muted)]">—</p>
      ) : (
        <div className="mt-1 flex items-baseline gap-1">
          <span className="text-2xl font-semibold text-[var(--foreground)]">{formatValue(value)}</span>
          {unit && <span className="text-xs text-[var(--foreground-muted)]">{unit}</span>}
        </div>
      )}
      {hasDelta && (
        <p
          className="mt-1 text-xs font-medium"
          style={{ color: isGood ? "var(--status-good)" : "var(--status-critical)" }}
        >
          {isUp ? "▲" : "▼"} {Math.abs(delta!)}
          {unit} · 7g
        </p>
      )}
    </div>
  );
}
