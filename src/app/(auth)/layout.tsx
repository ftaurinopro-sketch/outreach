export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--background)] px-4 py-10">
      <div className="mb-8 flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--series-blue)] text-sm font-bold text-white">
          A
        </span>
        <span className="text-xl font-semibold tracking-tight text-[var(--foreground)]">Athlete OS</span>
      </div>
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-[var(--surface)] p-6 sm:p-8">
        {children}
      </div>
    </div>
  );
}
