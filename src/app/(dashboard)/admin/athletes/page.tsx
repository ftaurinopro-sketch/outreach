import { redirect } from "next/navigation";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { createSupabaseServerClient, hasSupabaseConfig } from "@/lib/supabase/server";
import { isSuperadminUser } from "@/lib/auth/superadmin";
import InviteAthleteForm from "@/components/InviteAthleteForm";
import AthleteRow from "@/components/AthleteRow";

export default async function AthletesAdminPage() {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!isSuperadminUser(user.email, profile?.role)) redirect("/");

  if (!hasSupabaseConfig()) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <p className="text-sm text-[var(--foreground-muted)]">
          Manca <code>SUPABASE_SERVICE_ROLE_KEY</code> in <code>.env.local</code> — necessaria per gestire gli atleti.
        </p>
      </div>
    );
  }

  const admin = createSupabaseServerClient();
  const [{ data: authUsers }, { data: profiles }] = await Promise.all([
    admin.auth.admin.listUsers(),
    admin.from("profiles").select("id, role, display_name, created_at"),
  ]);

  const profileById = new Map((profiles ?? []).map((p) => [p.id, p]));
  const athletes = (authUsers?.users ?? [])
    .map((u) => ({
      id: u.id,
      email: u.email ?? "",
      role: profileById.get(u.id)?.role ?? "athlete",
      displayName: profileById.get(u.id)?.display_name ?? null,
      createdAt: u.created_at,
    }))
    .sort((a, b) => a.email.localeCompare(b.email));

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
      <h1 className="text-xl font-semibold text-[var(--foreground)]">Atleti</h1>
      <p className="mt-1 text-sm text-[var(--foreground-muted)]">Invita nuovi atleti e gestisci l&apos;accesso.</p>

      <div className="mt-6">
        <InviteAthleteForm />
      </div>

      <div className="mt-6 space-y-2">
        {athletes.map((a) => (
          <AthleteRow key={a.id} id={a.id} email={a.email} role={a.role} currentUserId={user.id} />
        ))}
        {athletes.length === 0 && <p className="text-sm text-[var(--foreground-muted)]">Nessun atleta ancora.</p>}
      </div>
    </div>
  );
}
