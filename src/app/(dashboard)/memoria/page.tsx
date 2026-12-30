import { createSupabaseUserClient, getCurrentUser } from "@/lib/supabase/user";
import { getCoachNotes } from "@/lib/coach/queries";
import GlassCard from "@/components/GlassCard";
import CoachMemoryCloud from "@/components/CoachMemoryCloud";
import CoachNotesList from "@/components/CoachNotesList";
import AddCoachNoteSheet from "@/components/AddCoachNoteSheet";

export default async function MemoriaPage() {
  const supabase = await createSupabaseUserClient();
  const user = await getCurrentUser();
  if (!user) return null;

  const notes = await getCoachNotes(supabase, user.id);

  return (
    <div className="mx-auto max-w-5xl px-5 py-5 lg:px-8 lg:py-6">
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--foreground)] lg:text-3xl">Memoria del coach</h1>
      <p className="mt-1 text-sm text-[var(--foreground-muted)]">
        {notes.length > 0 ? `${notes.length} note / obiettivi, piani e pensieri` : "Obiettivi, piani e pensieri — tutti in un posto."}
      </p>

      <div className="enter-stagger mt-5 grid grid-cols-1 gap-3 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <GlassCard className="h-[420px]" interactive={false}>
            <CoachMemoryCloud notes={notes} />
          </GlassCard>
        </div>
        <div className="lg:col-span-4">
          <GlassCard>
            <p className="mb-3 text-sm font-medium text-[var(--foreground)]">Tutte le note</p>
            {notes.length > 0 ? (
              <CoachNotesList notes={notes} />
            ) : (
              <p className="text-xs text-[var(--foreground-muted)]">Nessuna nota ancora.</p>
            )}
          </GlassCard>
        </div>
      </div>

      <AddCoachNoteSheet />
    </div>
  );
}
