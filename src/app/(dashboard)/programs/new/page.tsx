import { redirect } from "next/navigation";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { hasSupabaseConfig } from "@/lib/supabase/server";
import { isSuperadminUser } from "@/lib/auth/superadmin";
import { listAthletes } from "@/lib/auth/listAthletes";
import NewProgramClient from "@/components/NewProgramClient";

export default async function NewProgramPage() {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const isSuperadmin = isSuperadminUser(user.email, profile?.role);

  const athletes = isSuperadmin && hasSupabaseConfig() ? await listAthletes(user.id) : [];

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
      <h1 className="mb-5 text-xl font-semibold text-[var(--foreground)]">Nuovo programma</h1>
      <NewProgramClient currentUserId={user.id} athletes={athletes} />
    </div>
  );
}
