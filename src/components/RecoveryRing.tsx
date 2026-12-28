import Sparkline from "@/components/Sparkline";

function colorForScore(score: number): string {
  if (score >= 67) return "var(--status-good)";
  if (score >= 34) return "var(--status-warning)";
  return "var(--status-critical)";
}

function labelForScore(score: number): string {
  if (score >= 67) return "Pronto a spingere";
  if (score >= 34) return "Recupero parziale";
  return "Serve riposo";
}

export default function RecoveryRing({
  score,
  sparklineValues,
  deltaVs7d,
}: {
  score: number | null;
  sparklineValues?: number[];
  deltaVs7d?: number | null;
}) {
  const size = 148;
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;

  if (score === null) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[var(--surface)] p-6">
        <div
          className="flex items-center justify-center rounded-full border-4 border-dashed"
          style={{ width: size, height: size, borderColor: "var(--hairline)" }}
        >
          <span className="px-4 text-center text-xs text-[var(--foreground-muted)]">
            Collega un wearable o aggiungi una misurazione
          </span>
        </div>
      </div>
    );
  }

  const color = colorForScore(score);
  const dash = (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-white/10 bg-[var(--surface)] p-6">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--hairline)" strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference - dash}`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-5xl font-semibold text-[var(--foreground)]">{Math.round(score)}</span>
          <span className="text-[10px] uppercase tracking-wide text-[var(--foreground-muted)]">Recovery</span>
        </div>
      </div>
      <p className="text-sm font-medium" style={{ color }}>
        {labelForScore(score)}
      </p>
      {sparklineValues && sparklineValues.length >= 2 && (
        <div className="flex items-center gap-2">
          <Sparkline values={sparklineValues} color={color} />
          {typeof deltaVs7d === "number" && deltaVs7d !== 0 && (
            <span className="text-[11px] font-medium text-[var(--foreground-muted)]">
              {deltaVs7d > 0 ? "▲" : "▼"} {Math.abs(deltaVs7d)} · 7g
            </span>
          )}
        </div>
      )}
    </div>
  );
}
