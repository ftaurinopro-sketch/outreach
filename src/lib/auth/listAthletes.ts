import { createSupabaseServerClient } from "@/lib/supabase/server";

export type AthleteOption = { id: string; email: string };

// Service-role listing (bypasses RLS) — only ever called after the caller
// has already been confirmed as superadmin.
export async function listAthletes(excludeUserId?: string): Promise<AthleteOption[]> {
  const admin = createSupabaseServerClient();
  const { data } = await admin.auth.admin.listUsers();
  return (data?.users ?? [])
    .filter((u) => u.id !== excludeUserId && u.email)
    .map((u) => ({ id: u.id, email: u.email! }))
    .sort((a, b) => a.email.localeCompare(b.email));
}
