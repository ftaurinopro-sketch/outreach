import type { ProgramPushInput, PushResult } from "./types";

// Best-effort client against Hevy's public API (api.hevyapp.com) — built
// from third-party documentation (community Swagger mirrors, the hevy-mcp
// and hevy-http-mcp projects), NOT Hevy's own docs, since those sit behind
// a Hevy Pro login we don't have test access to. Never verified against a
// real account. If it 4xxs, the likely culprits, in order: (1) the request
// body may need to be unwrapped (no top-level "routine" key — some
// community examples go either way), (2) exercise_templates' response
// shape may differ from what normalizeTemplates() expects below. Treat
// every call here as unverified, same posture as this repo's other
// best-effort external integrations.

const BASE_URL = "https://api.hevyapp.com";

type ExerciseTemplate = { id: string; title: string };

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

async function hevyFetch(path: string, apiKey: string, init?: RequestInit): Promise<Response> {
  return fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "api-key": apiKey,
      accept: "application/json",
      "content-type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
}

async function fetchAllExerciseTemplates(apiKey: string): Promise<ExerciseTemplate[]> {
  const templates: ExerciseTemplate[] = [];
  let page = 1;
  const pageSize = 100;
  // Hard cap at 10 pages (1000 templates) — Hevy's own library is a few
  // hundred exercises, this is just a safety bound against an unexpected
  // response shape causing an infinite loop.
  for (let i = 0; i < 10; i++) {
    const res = await hevyFetch(`/v1/exercise_templates?page=${page}&pageSize=${pageSize}`, apiKey);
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

export async function pushProgramToHevy(apiKey: string, program: ProgramPushInput): Promise<PushResult> {
  const templates = await fetchAllExerciseTemplates(apiKey);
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
    const res = await hevyFetch("/v1/routines", apiKey, {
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
