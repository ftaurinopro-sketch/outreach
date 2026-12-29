import { NextResponse } from "next/server";
import { createSupabaseUserClient } from "@/lib/supabase/user";
import { getValidHevyAccessToken } from "@/lib/integrations/hevy";

// Temporary diagnostic route to inspect Hevy's real workouts-read response
// shape against a live connected account, before building a sync against
// it. Requires the caller's own session (no cross-user access) — delete
// this route once the schema is confirmed.
export async function GET() {
  const supabase = await createSupabaseUserClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "not authenticated" }, { status: 401 });

  const token = await getValidHevyAccessToken(supabase, user.id);
  if (!token) return NextResponse.json({ error: "no hevy connection" }, { status: 400 });

  const res = await fetch("https://api.hevyapp.com/v1/workouts?page=1&pageSize=3", {
    headers: { authorization: `Bearer ${token}`, accept: "application/json" },
  });
  const body = await res.text();
  return NextResponse.json({ status: res.status, body: body.slice(0, 8000) });
}
