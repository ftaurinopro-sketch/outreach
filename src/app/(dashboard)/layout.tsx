import Sidebar from "@/components/Sidebar";
import { createSupabaseUserClient, getCurrentUser, hasSupabaseAuthConfig } from "@/lib/supabase/user";
import { isSuperadminUser } from "@/lib/auth/superadmin";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  if (!hasSupabaseAuthConfig()) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--background)] px-6 text-center">
        <div className="max-w-sm">
          <h1 className="text-lg font-semibold text-[var(--foreground)]">Configurazione richiesta</h1>
          <p className="mt-2 text-sm text-[var(--foreground-muted)]">
            Manca <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> (e <code>SUPABASE_SERVICE_ROLE_KEY</code>) in{" "}
            <code>.env.local</code>. Prendile da Supabase → Project Settings → API, poi riavvia il server.
          </p>
        </div>
      </div>
    );
  }

  let isSuperadmin = false;
  const supabase = await createSupabaseUserClient();
  const user = await getCurrentUser();
  if (user) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    isSuperadmin = isSuperadminUser(user.email, profile?.role);
  }

  return (
    <div className="relative flex min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background:
            "radial-gradient(ellipse 70% 50% at 15% -10%, rgba(51,140,237,0.22), transparent 60%), " +
            "radial-gradient(ellipse 60% 45% at 95% 0%, rgba(152,135,239,0.16), transparent 60%), " +
            "radial-gradient(ellipse 80% 55% at 50% 110%, rgba(0,168,136,0.14), transparent 60%), " +
            "var(--background)",
        }}
      />
      <Sidebar isSuperadmin={isSuperadmin} />
      <main className="relative flex-1 overflow-y-auto pb-20 md:pb-0">{children}</main>
    </div>
  );
}
