// Small pill tag, top-right of a card — a status ("In linea") or a baseline
// ("Base 52 bpm"). Status colors are reserved: never reused as a metric color.
export default function CardTag({
  children,
  tone = "neutral",
}: {
  children: React.ReactNode;
  tone?: "good" | "warning" | "critical" | "neutral";
}) {
  const color =
    tone === "good"
      ? "var(--status-good)"
      : tone === "warning"
        ? "var(--status-warning)"
        : tone === "critical"
          ? "var(--status-critical)"
          : "var(--foreground-muted)";

  return (
    <span
      className="rounded-full border px-2 py-0.5 text-[10px] font-medium whitespace-nowrap"
      style={{ borderColor: `${color}40`, color, backgroundColor: `${color}1a` }}
    >
      {children}
    </span>
  );
}
