import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { programDraftSchema } from "@/lib/programs/schema";
import { updateProgram } from "@/lib/programs/save";

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const parsed = programDraftSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dati non validi" }, { status: 400 });
  }

  // RLS (programs_write_created) already confines this to programs the
  // caller created — update/delete affecting 0 rows reads the same as
  // "not found" to the caller either way.
  try {
    await updateProgram(supabase, id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Errore nel salvataggio" }, { status: 500 });
  }
}

const statusSchema = z.object({ status: z.enum(["draft", "active", "archived"]) });

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const parsed = statusSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Stato non valido" }, { status: 400 });

  const { error } = await supabase.from("programs").update({ status: parsed.data.status }).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const { error } = await supabase.from("programs").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
