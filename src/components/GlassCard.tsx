export default function GlassCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-white/10 bg-black/50 p-5 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_1px_0_rgba(255,255,255,0.08)_inset,0_20px_50px_-20px_rgba(0,0,0,0.75)] ${className}`}
    >
      {children}
    </div>
  );
}
