import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { DISCIPLINES } from "@/lib/races/types";

const createSchema = z.object({
  ownerId: z.string().uuid(),
  name: z.string().min(1).max(120),
  discipline: z.enum(DISCIPLINES),
  raceDate: z.string().min(1),
  goalTimeSeconds: z.number().int().positive().nullable(),
  notes: z.string().max(2000).default(""),
});

export async function POST(request: Request) {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const parsed = createSchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Dati non validi" }, { status: 400 });

  const { error } = await supabase.from("races").insert({
    owner_id: parsed.data.ownerId,
    created_by: user.id,
    name: parsed.data.name,
    discipline: parsed.data.discipline,
    race_date: parsed.data.raceDate,
    goal_time_seconds: parsed.data.goalTimeSeconds,
    notes: parsed.data.notes,
  });
  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  return NextResponse.json({ ok: true });
}
