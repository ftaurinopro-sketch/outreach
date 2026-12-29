import Link from "next/link";
import { Dumbbell, Plus } from "lucide-react";
import { createSupabaseUserClient, getCurrentUser } from "@/lib/supabase/user";

const STATUS_LABELS: Record<string, string> = { draft: "Bozza", active: "Attivo", archived: "Archiviato" };
const STATUS_COLORS: Record<string, string> = {
  draft: "var(--foreground-muted)",
  active: "var(--status-good)",
  archived: "var(--foreground-muted)",
};

export default async function ProgramsPage() {
  const supabase = await createSupabaseUserClient();
  const user = await getCurrentUser();
  if (!user) return null;

  const { data: programs } = await supabase
    .from("programs")
    .select("id, title, status, owner_id, updated_at")
    .order("updated_at", { ascending: false });

  return (
    <div className="mx-auto max-w-4xl px-6 py-8 lg:px-10 lg:py-10">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)] lg:text-3xl">Programmi</h1>
        <Link
          href="/programs/new"
          className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(51,140,237,0.6)] transition hover:opacity-90"
          style={{ background: "linear-gradient(135deg, #5fa7f2, var(--series-blue))" }}
        >
          <Plus className="h-4 w-4" /> Nuovo
        </Link>
      </div>

      {!programs || programs.length === 0 ? (
        <div className="flex flex-col items-center px-4 py-16 text-center">
          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--series-blue)]/15">
            <Dumbbell className="h-6 w-6" style={{ color: "var(--series-blue)" }} />
          </span>
          <p className="text-sm text-[var(--foreground-muted)]">
            Nessun programma ancora. Scrivine uno a mano o carica un PDF.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {programs.map((p) => (
            <Link
              key={p.id}
              href={`/programs/${p.id}`}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-black/50 backdrop-blur-2xl backdrop-saturate-150 px-4 py-3"
            >
              <span className="text-sm font-medium text-[var(--foreground)]">{p.title}</span>
              <span className="text-xs font-medium" style={{ color: STATUS_COLORS[p.status] }}>
                {STATUS_LABELS[p.status] ?? p.status}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
