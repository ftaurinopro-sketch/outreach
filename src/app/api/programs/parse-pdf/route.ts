import { NextResponse } from "next/server";
import { hasClaudeConfig } from "@/lib/claude";
import { parseProgramPdf } from "@/lib/programs/parsePdf";
import { createSupabaseUserClient } from "@/lib/supabase/user";

const MAX_FILE_BYTES = 15 * 1024 * 1024;

export async function POST(request: Request) {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Non autenticato" }, { status: 401 });

  if (!hasClaudeConfig()) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY non configurata: necessaria per leggere il PDF." },
      { status: 501 }
    );
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File) || file.type !== "application/pdf") {
    return NextResponse.json({ error: "File non valido: serve un PDF." }, { status: 400 });
  }
  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: "File troppo grande (max 15MB)." }, { status: 400 });
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const draft = await parseProgramPdf(buffer);
    return NextResponse.json(draft);
  } catch (error) {
    console.error("Program PDF parse error", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Errore durante la lettura del PDF" },
      { status: 502 }
    );
  }
}
