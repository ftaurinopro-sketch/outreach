import type { LucideIcon } from "lucide-react";

export default function SectionHeader({ icon: Icon, label, className = "" }: { icon: LucideIcon; label: string; className?: string }) {
  return (
    <div className={`mb-2 mt-7 flex items-center gap-2 first:mt-0 ${className}`}>
      <Icon className="h-4 w-4" style={{ color: "var(--series-blue)" }} />
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--foreground-muted)]">{label}</p>
    </div>
  );
}
