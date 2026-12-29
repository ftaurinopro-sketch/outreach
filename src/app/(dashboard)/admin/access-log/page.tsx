import { redirect } from "next/navigation";
import { createSupabaseUserClient, getCurrentUser } from "@/lib/supabase/user";
import { createSupabaseServerClient, hasSupabaseConfig } from "@/lib/supabase/server";
import { isSuperadminUser } from "@/lib/auth/superadmin";

const MAX_ROWS = 200;

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("it-IT", { dateStyle: "medium", timeStyle: "short" });
}

export default async function AccessLogPage() {
  const supabase = await createSupabaseUserClient();
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!isSuperadminUser(user.email, profile?.role)) redirect("/");

  if (!hasSupabaseConfig()) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8">
        <p className="text-sm text-[var(--foreground-muted)]">
          Manca <code>SUPABASE_SERVICE_ROLE_KEY</code> in <code>.env.local</code> — necessaria per leggere il log accessi.
        </p>
      </div>
    );
  }

  const admin = createSupabaseServerClient();
  const [{ data: authUsers }, { data: logRows }] = await Promise.all([
    admin.auth.admin.listUsers(),
    admin
      .from("access_log")
      .select("user_id, occurred_at, user_agent, ip")
      .order("occurred_at", { ascending: false })
      .limit(MAX_ROWS),
  ]);

  const emailById = new Map((authUsers?.users ?? []).map((u) => [u.id, u.email ?? u.id]));
  const overview = (authUsers?.users ?? [])
    .map((u) => ({ id: u.id, email: u.email ?? u.id, lastSignInAt: u.last_sign_in_at ?? null, createdAt: u.created_at }))
    .sort((a, b) => (b.lastSignInAt ?? "").localeCompare(a.lastSignInAt ?? ""));

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:py-8">
      <h1 className="text-xl font-semibold text-[var(--foreground)]">Log accessi</h1>
      <p className="mt-1 text-sm text-[var(--foreground-muted)]">Ultimo accesso per utente, e lo storico dei login.</p>

      <div className="mt-6 space-y-2">
        {overview.map((u) => (
          <div key={u.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150 px-4 py-3">
            <span className="truncate text-sm font-medium text-[var(--foreground)]">{u.email}</span>
            <span className="shrink-0 text-xs text-[var(--foreground-muted)]">
              ultimo accesso {formatDateTime(u.lastSignInAt)}
            </span>
          </div>
        ))}
        {overview.length === 0 && <p className="text-sm text-[var(--foreground-muted)]">Nessun utente ancora.</p>}
      </div>

      <h2 className="mb-2 mt-8 text-sm font-semibold text-[var(--foreground)]">Storico login (ultimi {MAX_ROWS})</h2>
      <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-white/10 text-[var(--foreground-muted)]">
              <th className="px-3 py-2 font-medium">Utente</th>
              <th className="px-3 py-2 font-medium">Quando</th>
              <th className="px-3 py-2 font-medium">IP</th>
              <th className="px-3 py-2 font-medium">User agent</th>
            </tr>
          </thead>
          <tbody>
            {(logRows ?? []).map((row, i) => (
              <tr key={i} className="border-b border-white/5 last:border-0">
                <td className="whitespace-nowrap px-3 py-2 text-[var(--foreground)]">{emailById.get(row.user_id) ?? row.user_id}</td>
                <td className="whitespace-nowrap px-3 py-2 text-[var(--foreground-muted)]">{formatDateTime(row.occurred_at)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-[var(--foreground-muted)]">{row.ip ?? "—"}</td>
                <td className="max-w-xs truncate px-3 py-2 text-[var(--foreground-muted)]">{row.user_agent ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {(logRows ?? []).length === 0 && <p className="px-3 py-4 text-sm text-[var(--foreground-muted)]">Nessun accesso registrato ancora.</p>}
      </div>
    </div>
  );
}
