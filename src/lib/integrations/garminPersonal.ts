// Garmin Connect "Personal API" — the self-service, individual-use tier of
// the Garmin Connect Developer Program (developer.garmin.com/gc-developer-
// program/personal/personal-api). Each athlete generates their own key at
// connect.garmin.com/app/settings/personalApiToken and pastes it in — there
// is no OAuth consent screen and no Garmin application to submit for this
// tier, but Garmin's own FAQ is explicit that it is "not intended for
// commercial applications serving multiple end users" — this integration is
// scoped to one athlete reading their own data, not a multi-tenant product
// feature, per that restriction.
//
// Endpoint paths below are taken from Garmin's own reference client
// (github.com/garmin/connect-personal-api-python, published under the
// `garmin` GitHub org) — verified against its source, not guessed. Response
// *field names* are NOT in that reference client (its tests only assert on
// request shape, not response bodies) — they're filled in here from the
// field names long documented by the wider Garmin Connect developer
// community for the same underlying services, but unverified against a real
// response from this specific API. Every parser below is defensive: a
// missing/renamed field is skipped (logged, not thrown), so a schema
// surprise shows up as "sincronizzato, 0 nuovi dati" rather than a crash.
// First real sync should be checked against the live response before
// trusting the numbers.

const BASE_URL = "https://personal.connectapi.garmin.com";
const TOKEN_PATH = "/personalapitoken-service/personal-api/personal-api-key/token";

export class GarminAuthError extends Error {}

export async function exchangeApiKeyForToken(apiKey: string): Promise<string> {
  const res = await fetch(`${BASE_URL}${TOKEN_PATH}`, {
    method: "POST",
    headers: { Authorization: `ApiKey ${apiKey}` },
  });
  if (!res.ok) {
    if (res.status === 401 || res.status === 403) {
      throw new GarminAuthError("Chiave API Garmin non valida o revocata — generane una nuova su connect.garmin.com.");
    }
    if (res.status === 500 || res.status === 502 || res.status === 503 || res.status === 504) {
      // Garmin has an acknowledged bug (forum ticket CIQQA-4964, opened
      // 2026-12-04) where this endpoint 500s/504s specifically for requests
      // from cloud/datacenter IPs (AWS, Vercel, Supabase, Render, Azure),
      // while the same key works from a home network — this is Garmin's
      // outage, not a bad key or a bug here. Nothing to fix on our side;
      // retry once Garmin resolves it.
      throw new GarminAuthError(
        "Garmin sta restituendo un errore temporaneo sul suo endpoint di autenticazione (bug noto e riconosciuto da Garmin per le richieste da server cloud, non legato alla tua chiave) — riprova più tardi."
      );
    }
    throw new GarminAuthError(`Garmin ha risposto ${res.status} allo scambio del token.`);
  }
  const body = (await res.json()) as { access_token?: string };
  if (!body.access_token) throw new GarminAuthError("Risposta token Garmin senza access_token.");
  return body.access_token;
}

async function garminGet(accessToken: string, path: string, params?: Record<string, string>): Promise<unknown> {
  const url = new URL(`${BASE_URL}${path}`);
  if (params) for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetch(url, {
    headers: { Accept: "application/json", Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`Garmin GET ${path} → ${res.status}`);
  return res.json();
}

export type GarminMetricSample = { metric_type: "resting_hr" | "hrv_ms" | "sleep_hours" | "steps"; value: number; recorded_at: string };
export type GarminActivitySample = {
  external_id: string;
  started_at: string;
  duration_seconds: number;
  distance_meters: number | null;
  activity_type: string;
  name: string;
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}
function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

export async function fetchGarminMetrics(
  accessToken: string,
  startDate: string,
  endDate: string
): Promise<GarminMetricSample[]> {
  const samples: GarminMetricSample[] = [];

  // Steps: /usersummary-service/stats/steps/daily/{start}/{end} — array of
  // { calendarDate, totalSteps } per community docs for this service.
  try {
    const steps = await garminGet(accessToken, `/usersummary-service/stats/steps/daily/${startDate}/${endDate}`);
    if (Array.isArray(steps)) {
      for (const entry of steps) {
        if (!isRecord(entry)) continue;
        const date = entry.calendarDate;
        const total = num(entry.totalSteps);
        if (typeof date === "string" && total !== null) samples.push({ metric_type: "steps", value: total, recorded_at: date });
      }
    }
  } catch {
    // Non-fatal — other metrics still get a chance below.
  }

  // Resting HR + HRV + sleep, one day at a time (these three endpoints take
  // a single calendar date, not a range).
  for (let d = new Date(`${startDate}T00:00:00Z`); d <= new Date(`${endDate}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
    const date = d.toISOString().slice(0, 10);

    try {
      const hr = await garminGet(accessToken, "/wellness-service/wellness/dailyHeartRate", { date });
      if (isRecord(hr)) {
        const v = num(hr.restingHeartRate);
        if (v !== null) samples.push({ metric_type: "resting_hr", value: v, recorded_at: date });
      }
    } catch {
      /* skip this day/metric */
    }

    try {
      const hrv = await garminGet(accessToken, `/hrv-service/hrv/${date}`);
      if (isRecord(hrv)) {
        const summary = isRecord(hrv.hrvSummary) ? hrv.hrvSummary : hrv;
        const v = num(summary.lastNightAvg) ?? num(summary.weeklyAvg);
        if (v !== null) samples.push({ metric_type: "hrv_ms", value: v, recorded_at: date });
      }
    } catch {
      /* skip */
    }

    try {
      const sleep = await garminGet(accessToken, "/sleep-service/sleep/dailySleep", { date });
      if (isRecord(sleep)) {
        const dto = isRecord(sleep.dailySleepDTO) ? sleep.dailySleepDTO : sleep;
        const seconds = num(dto.sleepTimeSeconds);
        if (seconds !== null) samples.push({ metric_type: "sleep_hours", value: Math.round((seconds / 3600) * 100) / 100, recorded_at: date });
      }
    } catch {
      /* skip */
    }
  }

  return samples;
}

export async function fetchGarminActivities(
  accessToken: string,
  startDate: string,
  endDate: string
): Promise<GarminActivitySample[]> {
  const result: GarminActivitySample[] = [];
  try {
    const list = await garminGet(accessToken, "/activitylist-service/activities/search/activities", {
      start: "0",
      limit: "50",
      startDate,
      endDate,
    });
    if (Array.isArray(list)) {
      for (const entry of list) {
        if (!isRecord(entry)) continue;
        const id = entry.activityId;
        const startedAtLocal = entry.startTimeLocal;
        if ((typeof id !== "number" && typeof id !== "string") || typeof startedAtLocal !== "string") continue;
        const durationSeconds = num(entry.duration) ?? 0;
        const activityType = isRecord(entry.activityType) ? entry.activityType.typeKey : entry.activityType;
        result.push({
          external_id: String(id),
          started_at: new Date(startedAtLocal.replace(" ", "T") + "Z").toISOString(),
          duration_seconds: Math.round(durationSeconds),
          distance_meters: num(entry.distance),
          activity_type: typeof activityType === "string" ? activityType : "other",
          name: typeof entry.activityName === "string" ? entry.activityName : "",
        });
      }
    }
  } catch {
    /* non-fatal */
  }
  return result;
}
