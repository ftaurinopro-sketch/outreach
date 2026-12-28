import { createSupabaseUserClient } from "@/lib/supabase/user";
import { isSuperadminUser } from "@/lib/auth/superadmin";

// Shared guard for every /api/admin/* route: confirms the caller's own
// session belongs to a superadmin before any service-role (RLS-bypassing)
// operation runs. Returns null when authorized, or the user id when it is.
export async function requireSuperadminUserId(): Promise<string | null> {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (!isSuperadminUser(user.email, profile?.role)) return null;

  return user.id;
}
