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
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[var(--background)]">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-55"
          style={{
            backgroundImage: "url(https://images.unsplash.com/photo-1604223190546-a43e4c7f29d7?q=80&w=1600&auto=format&fit=crop)",
            filter: "blur(18px) saturate(1.15)",
            transform: "scale(1.1)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(5,5,8,0.55) 0%, rgba(5,5,8,0.75) 40%, rgba(5,5,8,0.92) 100%), " +
              "radial-gradient(ellipse 80% 60% at 50% 0%, transparent 0%, rgba(5,5,8,0.5) 70%)",
          }}
        />
        <p className="absolute bottom-2 right-3 text-[10px] text-white/25">Photo: Sven Pieren on Unsplash</p>
      </div>
      <Sidebar isSuperadmin={isSuperadmin} />
      <main className="relative flex-1 overflow-y-auto pb-20 md:pb-0">{children}</main>
    </div>
  );
}
