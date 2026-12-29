import type { SupabaseClient } from "@supabase/supabase-js";
import { decryptSecret, encryptSecret } from "@/lib/crypto";

type StoredStravaToken = { access_token: string; refresh_token: string; expires_at: number };

type StravaActivity = {
  id: number;
  name: string;
  type: string;
  sport_type?: string;
  start_date: string;
  moving_time: number;
  distance: number;
};

// Returns a usable access token for this user's Strava connection,
// refreshing and persisting it first if it has expired — Strava access
// tokens are short-lived (~6h), refresh tokens are long-lived. Returns
// null if the user has no Strava connection or the refresh itself fails.
export async function getValidStravaAccessToken(supabase: SupabaseClient, userId: string): Promise<string | null> {
  const { data: account } = await supabase
    .from("connected_accounts")
    .select("encrypted_credentials")
    .eq("user_id", userId)
    .eq("provider", "strava")
    .maybeSingle();
  if (!account?.encrypted_credentials) return null;

  const token = JSON.parse(decryptSecret(account.encrypted_credentials)) as StoredStravaToken;
  if (token.expires_at > Date.now() / 1000 + 60) return token.access_token;

  const clientId = process.env.STRAVA_CLIENT_ID;
  const clientSecret = process.env.STRAVA_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  const res = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: token.refresh_token,
      grant_type: "refresh_token",
    }),
  });
  if (!res.ok) return null;

  const refreshed = (await res.json()) as StoredStravaToken;
  await supabase
    .from("connected_accounts")
    .update({ encrypted_credentials: encryptSecret(JSON.stringify(refreshed)) })
    .eq("user_id", userId)
    .eq("provider", "strava");

  return refreshed.access_token;
}

// Fetches activities after `afterUnix` (Strava's own epoch-seconds cursor),
// newest first per page, up to 5 pages (1000 activities) as a safety bound.
export async function fetchStravaActivitiesSince(accessToken: string, afterUnix: number): Promise<StravaActivity[]> {
  const all: StravaActivity[] = [];
  for (let page = 1; page <= 5; page++) {
    const res = await fetch(
      `https://www.strava.com/api/v3/athlete/activities?after=${afterUnix}&per_page=200&page=${page}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    if (!res.ok) break;
    const batch = (await res.json()) as StravaActivity[];
    if (batch.length === 0) break;
    all.push(...batch);
    if (batch.length < 200) break;
  }
  return all;
}

export type StravaStream = { data: number[] };
export type StravaLatLngStream = { data: [number, number][] };
export type StravaStreams = Partial<
  Record<"time" | "distance" | "altitude" | "heartrate" | "velocity_smooth" | "cadence" | "watts", StravaStream>
> & { latlng?: StravaLatLngStream };

// Per-activity time series, fetched live (not stored) when a session detail
// page is opened — these are large and only needed for the one activity
// someone is actually looking at, not worth syncing/storing for every
// session up front.
export async function fetchStravaActivityStreams(accessToken: string, activityId: string): Promise<StravaStreams | null> {
  const keys = ["time", "distance", "altitude", "heartrate", "velocity_smooth", "cadence", "watts", "latlng"];
  const res = await fetch(
    `https://www.strava.com/api/v3/activities/${activityId}/streams?keys=${keys.join(",")}&key_by_type=true`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) return null;
  return (await res.json()) as StravaStreams;
}

export type StravaLap = {
  lap_index: number;
  name: string;
  distance: number;
  moving_time: number;
  elapsed_time: number;
  average_speed: number;
  average_heartrate?: number;
  max_heartrate?: number;
  total_elevation_gain?: number;
};

export async function fetchStravaActivityLaps(accessToken: string, activityId: string): Promise<StravaLap[]> {
  const res = await fetch(`https://www.strava.com/api/v3/activities/${activityId}/laps`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) return [];
  return (await res.json()) as StravaLap[];
}
