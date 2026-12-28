import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseUserClient } from "@/lib/supabase/user";

type Params = { params: Promise<{ id: string }> };

const patchSchema = z.object({
  bestTimeSeconds: z.number().int().positive().nullable().optional(),
  goalTimeSeconds: z.number().int().positive().nullable().optional(),
});

export async function PATCH(request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const parsed = patchSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Dati non validi" }, { status: 400 });

  const update: Record<string, number | null> = {};
  if (parsed.data.bestTimeSeconds !== undefined) update.best_time_seconds = parsed.data.bestTimeSeconds;
  if (parsed.data.goalTimeSeconds !== undefined) update.goal_time_seconds = parsed.data.goalTimeSeconds;

  const { error } = await supabase.from("races").update(update).eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: Params) {
  const { id } = await params;
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const { error } = await supabase.from("races").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ ok: true });
}
