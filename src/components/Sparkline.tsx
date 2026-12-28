// Tiny decorative trend line for a stat tile — not interactive (no hover/tooltip):
// the full MetricsTrendCard right below covers that job for the same data.
export default function Sparkline({
  values,
  color = "var(--series-blue)",
  width = 72,
  height = 28,
}: {
  values: number[];
  color?: string;
  width?: number;
  height?: number;
}) {
  if (values.length < 2) return null;

  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const stepX = width / (values.length - 1);
  const pad = 3; // keep the end marker's ring from clipping

  function yFor(v: number): number {
    return pad + ((height - pad * 2) * (max - v)) / span;
  }

  const linePath = values.map((v, i) => `${i === 0 ? "M" : "L"}${i * stepX},${yFor(v)}`).join(" ");
  const lastX = (values.length - 1) * stepX;
  const lastY = yFor(values[values.length - 1]);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="shrink-0 overflow-visible">
      <path d={linePath} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" opacity={0.85} />
      <circle cx={lastX} cy={lastY} r={2.5} fill={color} stroke="var(--surface)" strokeWidth={1} />
    </svg>
  );
}
