export type Provider = "hevy" | "strava" | "garmin" | "apple_health" | "android_health";

export const PROVIDERS: Provider[] = ["hevy", "strava", "garmin", "apple_health", "android_health"];

export const PROVIDER_LABELS: Record<Provider, string> = {
  hevy: "Hevy",
  strava: "Strava",
  garmin: "Garmin",
  apple_health: "Apple Watch / Apple Health",
  android_health: "Android Health Connect",
};

export type ConnectedAccountRow = {
  provider: Provider;
  status: "connected" | "error" | "disconnected";
  external_account_id: string | null;
  last_synced_at: string | null;
  last_error: string | null;
};
