import Sidebar from "@/components/Sidebar";
import BackgroundPhoto from "@/components/BackgroundPhoto";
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
    <div className="relative min-h-screen bg-[var(--background)] text-[var(--foreground)]">
      <BackgroundPhoto
        src="https://images.unsplash.com/photo-1604223190546-a43e4c7f29d7?q=80&w=1920&auto=format&fit=crop"
        credit="Photo: Sven Pieren on Unsplash"
      />
      <Sidebar isSuperadmin={isSuperadmin} />
      <main className="relative min-h-screen overflow-y-auto pb-24 sm:pb-0 sm:pl-16">{children}</main>
    </div>
  );
}
