export const METRIC_TYPES = [
  "weight_kg",
  "body_fat_pct",
  "resting_hr",
  "hrv_ms",
  "sleep_hours",
  "recovery_score",
  "steps",
  "vo2max",
  "strain",
] as const;

export type MetricType = (typeof METRIC_TYPES)[number];

export const METRIC_LABELS: Record<MetricType, string> = {
  weight_kg: "Peso",
  body_fat_pct: "Massa grassa",
  resting_hr: "FC a riposo",
  hrv_ms: "HRV",
  sleep_hours: "Sonno",
  recovery_score: "Recovery",
  steps: "Passi",
  vo2max: "VO2 max",
  strain: "Strain",
};

export const METRIC_UNITS: Record<MetricType, string> = {
  weight_kg: "kg",
  body_fat_pct: "%",
  resting_hr: "bpm",
  hrv_ms: "ms",
  sleep_hours: "h",
  recovery_score: "",
  steps: "",
  vo2max: "",
  strain: "",
};

export type MetricSource = "manual" | "hevy" | "strava" | "garmin" | "apple_health" | "android_health" | "ios_health";

export type BodyMetricPoint = {
  recorded_at: string; // date, YYYY-MM-DD
  value: number;
  source: MetricSource;
};
