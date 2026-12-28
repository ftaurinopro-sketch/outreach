import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSuperadminUserId } from "@/lib/auth/requireSuperadmin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type Params = { params: Promise<{ id: string }> };

const bodySchema = z.object({ role: z.enum(["athlete", "superadmin"]) });

export async function PATCH(request: Request, { params }: Params) {
  const callerId = await requireSuperadminUserId();
  if (!callerId) return NextResponse.json({ error: "Non autorizzato" }, { status: 403 });

  const { id } = await params;
  if (id === callerId) return NextResponse.json({ error: "Non puoi modificare il tuo stesso ruolo" }, { status: 400 });

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Ruolo non valido" }, { status: 400 });

  const admin = createSupabaseServerClient();
  const { error } = await admin.from("profiles").update({ role: parsed.data.role }).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: Params) {
  const callerId = await requireSuperadminUserId();
  if (!callerId) return NextResponse.json({ error: "Non autorizzato" }, { status: 403 });

  const { id } = await params;
  if (id === callerId) return NextResponse.json({ error: "Non puoi rimuovere te stesso" }, { status: 400 });

  const admin = createSupabaseServerClient();
  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({ ok: true });
}
