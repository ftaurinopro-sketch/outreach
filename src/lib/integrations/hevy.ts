import type { SupabaseClient } from "@supabase/supabase-js";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import type { ProgramPushInput, PushResult } from "./types";

// OAuth client against Hevy's public API (api.hevyapp.com / hevy.com),
// per developers.hevy.com/authentication — a real "Connect with Hevy"
// authorization-code flow, same shape as Strava's (see strava.ts). Access
// tokens are bearer, valid 1h; refresh tokens are single-use (each refresh
// returns a new one, the old one stops working). Needs a Hevy OAuth app
// registered at developers.hevy.com/apps (HEVY_CLIENT_ID/SECRET).

const BASE_URL = "https://api.hevyapp.com";

type StoredHevyToken = { access_token: string; refresh_token: string; expires_at: number };

type ExerciseTemplate = { id: string; title: string };

export type HevyExerciseTemplate = {
  id: string;
  title: string;
  primary_muscle_group: string | null;
  secondary_muscle_groups: string[];
  equipment: string | null;
};

export type HevySet = {
  index: number;
  type: string;
  weight_kg: number | null;
  reps: number | null;
};

export type HevyExercise = {
  exercise_template_id: string;
  title: string;
  sets: HevySet[];
};

export type HevyWorkout = {
  id: string;
  title: string;
  start_time: string;
  end_time: string | null;
  exercises: HevyExercise[];
};

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Returns a usable access token for this user's Hevy connection,
// refreshing and persisting it first if it has expired. Returns null if
// the user has no Hevy connection or the refresh itself fails.
export async function getValidHevyAccessToken(supabase: SupabaseClient, userId: string): Promise<string | null> {
  const { data: account } = await supabase
    .from("connected_accounts")
    .select("encrypted_credentials")
    .eq("user_id", userId)
    .eq("provider", "hevy")
    .maybeSingle();
  if (!account?.encrypted_credentials) return null;

  const token = JSON.parse(decryptSecret(account.encrypted_credentials)) as StoredHevyToken;
  if (token.expires_at > Date.now() / 1000 + 60) return token.access_token;

  const clientId = process.env.HEVY_CLIENT_ID;
  const clientSecret = process.env.HEVY_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  const res = await fetch("https://hevy.com/api/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: token.refresh_token,
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });
  if (!res.ok) return null;

  const refreshed = (await res.json()) as { access_token: string; refresh_token: string; expires_in: number };
  const stored: StoredHevyToken = {
    access_token: refreshed.access_token,
    refresh_token: refreshed.refresh_token,
    expires_at: Math.floor(Date.now() / 1000) + refreshed.expires_in,
  };
  await supabase
    .from("connected_accounts")
    .update({ encrypted_credentials: encryptSecret(JSON.stringify(stored)) })
    .eq("user_id", userId)
    .eq("provider", "hevy");

  return stored.access_token;
}

async function hevyFetch(path: string, accessToken: string, init?: RequestInit): Promise<Response> {
  return fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${accessToken}`,
      accept: "application/json",
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
}

async function fetchAllExerciseTemplates(accessToken: string): Promise<ExerciseTemplate[]> {
  const templates: ExerciseTemplate[] = [];
  let page = 1;
  const pageSize = 100;
  // Hard cap at 10 pages (1000 templates) — Hevy's own library is a few
  // hundred exercises, this is just a safety bound against an unexpected
  // response shape causing an infinite loop.
  for (let i = 0; i < 10; i++) {
    const res = await hevyFetch(`/v1/exercise_templates?page=${page}&pageSize=${pageSize}`, accessToken);
    if (!res.ok) break;
    const body = await res.json().catch(() => null);
    const batch: unknown[] = body?.exercise_templates ?? body?.data ?? [];
    if (!Array.isArray(batch) || batch.length === 0) break;
    for (const t of batch) {
      if (t && typeof t === "object" && "id" in t && "title" in t) {
        templates.push({ id: String((t as Record<string, unknown>).id), title: String((t as Record<string, unknown>).title) });
      }
    }
    if (batch.length < pageSize) break;
    page += 1;
  }
  return templates;
}

function resolveTemplateId(exerciseName: string, templates: ExerciseTemplate[]): string | null {
  const target = normalize(exerciseName);
  if (!target) return null;
  const exact = templates.find((t) => normalize(t.title) === target);
  if (exact) return exact.id;
  const partial = templates.find((t) => normalize(t.title).includes(target) || target.includes(normalize(t.title)));
  return partial?.id ?? null;
}

function buildSets(sets: number, reps: string) {
  const fixedReps = /^\d+$/.test(reps.trim()) ? Number(reps.trim()) : null;
  const count = Math.max(1, Math.min(sets, 20));
  return Array.from({ length: count }, () => ({
    type: "normal" as const,
    reps: fixedReps,
    weight_kg: null,
    rep_range: null,
  }));
}

export async function pushProgramToHevy(accessToken: string, program: ProgramPushInput): Promise<PushResult> {
  const templates = await fetchAllExerciseTemplates(accessToken);
  if (templates.length === 0) {
    return { ok: false, summary: "Non sono riuscito a leggere la libreria esercizi di Hevy (chiave non valida o API non raggiungibile)." };
  }

  const skipped = new Set<string>();
  let created = 0;

  for (const day of program.days) {
    const exercises = day.exercises
      .map((ex) => {
        const templateId = resolveTemplateId(ex.name, templates);
        if (!templateId) {
          skipped.add(ex.name);
          return null;
        }
        return {
          exercise_template_id: templateId,
          rest_seconds: ex.restSeconds || null,
          notes: ex.notes || null,
          sets: buildSets(ex.sets, ex.reps),
        };
      })
      .filter((e): e is NonNullable<typeof e> => e !== null);

    if (exercises.length === 0) continue;

    const title = day.label ? `${program.title} — ${day.label}` : `${program.title} — Giorno ${day.dayNumber}`;
    const res = await hevyFetch("/v1/routines", accessToken, {
      method: "POST",
      body: JSON.stringify({ routine: { title, notes: "", exercises } }),
    });

    if (res.ok) {
      created += 1;
    } else {
      const errorBody = await res.text().catch(() => "");
      return {
        ok: false,
        summary: `Creata/e ${created} routine su ${program.days.length}, poi errore su "${title}": ${res.status} ${errorBody.slice(0, 200)}`,
        skipped: Array.from(skipped),
      };
    }
  }

  return {
    ok: true,
    summary: `${created} routine create su Hevy.${skipped.size > 0 ? ` ${skipped.size} esercizi non trovati nella libreria Hevy (serve lo stesso nome): ${Array.from(skipped).join(", ")}.` : ""}`,
    skipped: Array.from(skipped),
  };
}

// Full exercise library with muscle groups — Hevy supplies
// primary_muscle_group/secondary_muscle_groups per exercise directly
// (confirmed live), so no separate muscle-mapping table is needed here.
export async function fetchAllExerciseTemplatesWithMuscleGroups(accessToken: string): Promise<HevyExerciseTemplate[]> {
  const templates: HevyExerciseTemplate[] = [];
  let page = 1;
  const pageSize = 100;
  for (let i = 0; i < 10; i++) {
    const res = await hevyFetch(`/v1/exercise_templates?page=${page}&pageSize=${pageSize}`, accessToken);
    if (!res.ok) break;
    const body = await res.json().catch(() => null);
    const batch: unknown[] = body?.exercise_templates ?? [];
    if (!Array.isArray(batch) || batch.length === 0) break;
    for (const t of batch) {
      if (t && typeof t === "object" && "id" in t) {
        const r = t as Record<string, unknown>;
        templates.push({
          id: String(r.id),
          title: String(r.title ?? ""),
          primary_muscle_group: typeof r.primary_muscle_group === "string" ? r.primary_muscle_group : null,
          secondary_muscle_groups: Array.isArray(r.secondary_muscle_groups) ? (r.secondary_muscle_groups as string[]) : [],
          equipment: typeof r.equipment === "string" ? r.equipment : null,
        });
      }
    }
    if (batch.length < pageSize) break;
    page += 1;
  }
  return templates;
}

// Logged workouts, newest first (confirmed live) — paginates forward only
// until it reaches one older than `sinceISO`, so a regular re-sync stays
// cheap. Capped at 20 pages (2000 workouts) as a safety bound.
export async function fetchRecentWorkouts(accessToken: string, sinceISO: string): Promise<HevyWorkout[]> {
  const workouts: HevyWorkout[] = [];
  const sinceMs = new Date(sinceISO).getTime();
  let page = 1;
  const pageSize = 10;
  for (let i = 0; i < 20; i++) {
    const res = await hevyFetch(`/v1/workouts?page=${page}&pageSize=${pageSize}`, accessToken);
    if (!res.ok) break;
    const body = await res.json().catch(() => null);
    const batch: unknown[] = body?.workouts ?? [];
    if (!Array.isArray(batch) || batch.length === 0) break;

    let reachedCutoff = false;
    for (const w of batch) {
      if (!w || typeof w !== "object") continue;
      const r = w as Record<string, unknown>;
      const startTime = String(r.start_time ?? "");
      if (new Date(startTime).getTime() < sinceMs) {
        reachedCutoff = true;
        break;
      }
      const exercises: HevyExercise[] = Array.isArray(r.exercises)
        ? (r.exercises as unknown[]).map((e) => {
            const er = e as Record<string, unknown>;
            const sets: HevySet[] = Array.isArray(er.sets)
              ? (er.sets as unknown[]).map((s, idx) => {
                  const sr = s as Record<string, unknown>;
                  return {
                    index: typeof sr.index === "number" ? sr.index : idx,
                    type: typeof sr.type === "string" ? sr.type : "normal",
                    weight_kg: typeof sr.weight_kg === "number" ? sr.weight_kg : null,
                    reps: typeof sr.reps === "number" ? sr.reps : null,
                  };
                })
              : [];
            return {
              exercise_template_id: String(er.exercise_template_id ?? ""),
              title: String(er.title ?? ""),
              sets,
            };
          })
        : [];
      const endTime = typeof r.end_time === "string" ? r.end_time : null;
      workouts.push({ id: String(r.id ?? ""), title: String(r.title ?? ""), start_time: startTime, end_time: endTime, exercises });
    }
    if (reachedCutoff || batch.length < pageSize) break;
    page += 1;
  }
  return workouts;
}
