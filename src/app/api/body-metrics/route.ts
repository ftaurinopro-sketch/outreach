import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { METRIC_TYPES } from "@/lib/bodyMetrics/types";

const bodySchema = z.object({
  metric_type: z.enum(METRIC_TYPES),
  value: z.number().finite(),
  recorded_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function POST(request: Request) {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  const json = await request.json();
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dati non validi" }, { status: 400 });
  }

  const { error } = await supabase.from("body_metrics").insert({
    user_id: user.id,
    metric_type: parsed.data.metric_type,
    value: parsed.data.value,
    recorded_at: parsed.data.recorded_at,
    source: "manual",
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
