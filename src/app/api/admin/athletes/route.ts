import { NextResponse } from "next/server";
import { z } from "zod";
import { requireSuperadminUserId } from "@/lib/auth/requireSuperadmin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const bodySchema = z.object({ email: z.string().email() });

export async function POST(request: Request) {
  const callerId = await requireSuperadminUserId();
  if (!callerId) return NextResponse.json({ error: "Non autorizzato" }, { status: 403 });

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Email non valida" }, { status: 400 });

  const admin = createSupabaseServerClient();
  const redirectTo = process.env.NEXT_PUBLIC_SITE_URL ? `${process.env.NEXT_PUBLIC_SITE_URL}/` : undefined;
  const { data, error } = await admin.auth.admin.inviteUserByEmail(parsed.data.email, { redirectTo });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (data.user) {
    await admin.from("profiles").update({ invited_by: callerId }).eq("id", data.user.id);
  }

  return NextResponse.json({ ok: true });
}
