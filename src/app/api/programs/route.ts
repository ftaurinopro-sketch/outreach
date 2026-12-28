import { NextResponse } from "next/server";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { isSuperadminUser } from "@/lib/auth/superadmin";
import { programDraftSchema } from "@/lib/programs/schema";
import { createProgram } from "@/lib/programs/save";

export async function POST(request: Request) {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const parsed = programDraftSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dati non validi" }, { status: 400 });
  }

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const isSuperadmin = isSuperadminUser(user.email, profile?.role);

  try {
    const id = await createProgram(supabase, user.id, isSuperadmin, parsed.data);
    return NextResponse.json({ id });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Errore nel salvataggio" }, { status: 500 });
  }
}
