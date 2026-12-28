import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { createSupabaseServerClient, hasSupabaseConfig } from "@/lib/supabase/server";
import { isSuperadminUser } from "@/lib/auth/superadmin";
import { loadProgramDraft } from "@/lib/programs/load";
import { decryptSecret } from "@/lib/crypto";
import { pushProgramToHevy, getValidHevyAccessToken } from "@/lib/integrations/hevy";
import { pushProgramToGarmin } from "@/lib/integrations/garmin";

type Params = { params: Promise<{ id: string }> };

const bodySchema = z.object({ provider: z.enum(["hevy", "garmin"]) });

export async function POST(request: Request, { params }: Params) {
  const { id } = await params;
  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) return NextResponse.json({ error: "Provider non valido" }, { status: 400 });

  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  // RLS already confines this select to programs the caller owns or
  // created — reaching null here means "not found", not "forbidden".
  const { data: program } = await supabase.from("programs").select("owner_id").eq("id", id).maybeSingle();
  if (!program) return NextResponse.json({ error: "Programma non trovato" }, { status: 404 });

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  const isSuperadmin = isSuperadminUser(user.email, profile?.role);
  if (program.owner_id !== user.id && !isSuperadmin) {
    return NextResponse.json({ error: "Non autorizzato" }, { status: 403 });
  }

  if (!hasSupabaseConfig()) {
    return NextResponse.json({ error: "SUPABASE_SERVICE_ROLE_KEY non configurata" }, { status: 503 });
  }

  // From here on: service-role client, since reading the owning athlete's
  // connected-account credentials (possibly not the caller, when a
  // superadmin pushes a program they built for someone else) is outside
  // what that athlete's own RLS policy lets the caller's session see.
  const admin = createSupabaseServerClient();

  const draft = await loadProgramDraft(admin, id);
  if (!draft) return NextResponse.json({ error: "Programma non trovato" }, { status: 404 });

  let result;
  if (parsed.data.provider === "hevy") {
    const accessToken = await getValidHevyAccessToken(admin, program.owner_id);
    if (!accessToken) {
      return NextResponse.json({ error: "Hevy non collegato o token non valido — ricollega in Connessioni." }, { status: 400 });
    }
    result = await pushProgramToHevy(accessToken, draft);
  } else {
    const { data: account } = await admin
      .from("connected_accounts")
      .select("encrypted_credentials")
      .eq("user_id", program.owner_id)
      .eq("provider", "garmin")
      .maybeSingle();

    if (!account?.encrypted_credentials) {
      return NextResponse.json({ error: "garmin non collegato per questo atleta." }, { status: 400 });
    }

    let apiKey: string;
    try {
      const credentials = JSON.parse(decryptSecret(account.encrypted_credentials));
      apiKey = credentials.api_key;
    } catch {
      return NextResponse.json({ error: "Credenziali non leggibili — ricollega l'account." }, { status: 500 });
    }

    result = await pushProgramToGarmin(apiKey, draft);
  }

  await admin.from("program_push_log").insert({
    program_id: id,
    provider: parsed.data.provider,
    status: result.ok ? "success" : "error",
    message: result.summary,
  });

  return NextResponse.json(result);
}
