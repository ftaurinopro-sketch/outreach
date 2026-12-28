import { notFound, redirect } from "next/navigation";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { hasSupabaseConfig } from "@/lib/supabase/server";
import { isSuperadminUser } from "@/lib/auth/superadmin";
import { listAthletes } from "@/lib/auth/listAthletes";
import ProgramBuilder from "@/components/ProgramBuilder";
import ProgramStatusBar from "@/components/ProgramStatusBar";
import type { ProgramDraft } from "@/lib/programs/types";

type Params = { params: Promise<{ id: string }> };

export default async function ProgramDetailPage({ params }: Params) {
  const { id } = await params;
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: program } = await supabase
    .from("programs")
    .select("id, title, description, status, owner_id")
    .eq("id", id)
    .maybeSingle();
  if (!program) notFound();

  const { data: days } = await supabase
    .from("program_days")
    .select("id, week_number, day_number, label, order_index")
    .eq("program_id", id)
    .order("order_index", { ascending: true });

  const dayIds = (days ?? []).map((d) => d.id);
  const { data: exercises } = dayIds.length
    ? await supabase
        .from("program_exercises")
        .select("day_id, name, sets, reps, rest_seconds, notes, order_index")
        .in("day_id", dayIds)
        .order("order_index", { ascending: true })
    : { data: [] };

  const draft: ProgramDraft = {
    title: program.title,
    description: program.description ?? "",
    days: (days ?? []).map((d) => ({
      weekNumber: d.week_number,
      dayNumber: d.day_number,
      label: d.label ?? "",
      exercises: (exercises ?? [])
        .filter((e) => e.day_id === d.id)
        .map((e) => ({
          name: e.name,
          sets: e.sets ?? 0,
          reps: e.reps ?? "",
          restSeconds: e.rest_seconds ?? 0,
          notes: e.notes ?? "",
        })),
    })),
  };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const isSuperadmin = isSuperadminUser(user.email, profile?.role);
  const athletes = isSuperadmin && hasSupabaseConfig() ? await listAthletes(user.id) : [];

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
      <h1 className="mb-1 text-xl font-semibold text-[var(--foreground)]">{program.title}</h1>
      <ProgramStatusBar programId={program.id} status={program.status} />
      <ProgramBuilder
        mode="edit"
        programId={program.id}
        initialDraft={draft}
        initialOwnerId={program.owner_id}
        athletes={athletes}
        currentUserId={user.id}
      />
    </div>
  );
}
