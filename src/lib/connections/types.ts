export type Provider = "hevy" | "strava" | "garmin" | "apple_health" | "android_health" | "ios_health";

export const PROVIDERS: Provider[] = ["hevy", "strava", "garmin", "apple_health", "android_health", "ios_health"];

export const PROVIDER_LABELS: Record<Provider, string> = {
  hevy: "Hevy",
  strava: "Strava",
  garmin: "Garmin",
  apple_health: "Apple Watch / Apple Health (dismesso)",
  android_health: "Android Health Connect",
  ios_health: "iPhone (Salute)",
};

export type ConnectedAccountRow = {
  provider: Provider;
  status: "connected" | "error" | "disconnected";
  external_account_id: string | null;
  last_synced_at: string | null;
  last_error: string | null;
};
