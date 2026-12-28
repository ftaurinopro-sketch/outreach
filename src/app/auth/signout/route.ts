import { NextResponse } from "next/server";
import { createSupabaseUserClient, hasSupabaseAuthConfig } from "@/lib/supabase/user";

export async function POST(request: Request) {
  if (hasSupabaseAuthConfig()) {
    const supabase = await createSupabaseUserClient();
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL("/login", request.url));
}
