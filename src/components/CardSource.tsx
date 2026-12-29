// Card footer: a small live dot + where the number came from. Every number
// on screen is labeled with its source, per the "real data only" rule.
export default function CardSource({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[var(--foreground-muted)]">
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: "var(--status-good)" }} />
      {children}
    </p>
  );
}
