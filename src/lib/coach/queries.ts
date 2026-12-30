import type { SupabaseClient } from "@supabase/supabase-js";
import type { CoachNote } from "./types";

export async function getCoachNotes(supabase: SupabaseClient, userId: string): Promise<CoachNote[]> {
  const { data } = await supabase
    .from("coach_notes")
    .select("id, kind, text, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  return data ?? [];
}
