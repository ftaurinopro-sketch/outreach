import { notFound, redirect } from "next/navigation";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { hasSupabaseConfig } from "@/lib/supabase/server";
import { isSuperadminUser } from "@/lib/auth/superadmin";
import { listAthletes } from "@/lib/auth/listAthletes";
import { loadProgramDraft } from "@/lib/programs/load";
import ProgramBuilder from "@/components/ProgramBuilder";
import ProgramStatusBar from "@/components/ProgramStatusBar";
import PushPanel from "@/components/PushPanel";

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
    .select("id, title, status, owner_id")
    .eq("id", id)
    .maybeSingle();
  if (!program) notFound();

  const draft = await loadProgramDraft(supabase, id);
  if (!draft) notFound();

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const isSuperadmin = isSuperadminUser(user.email, profile?.role);
  const athletes = isSuperadmin && hasSupabaseConfig() ? await listAthletes(user.id) : [];

  const { data: connected } = await supabase
    .from("connected_accounts")
    .select("provider")
    .eq("user_id", program.owner_id)
    .in("provider", ["hevy", "garmin"]);
  const connectedProviders = (connected ?? []).map((c) => c.provider);

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
      <h1 className="mb-1 text-xl font-semibold text-[var(--foreground)]">{program.title}</h1>
      <ProgramStatusBar programId={program.id} status={program.status} />
      <PushPanel programId={program.id} connectedProviders={connectedProviders} />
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
