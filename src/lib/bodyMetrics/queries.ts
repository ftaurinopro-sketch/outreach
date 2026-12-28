import type { SupabaseClient } from "@supabase/supabase-js";
import type { BodyMetricPoint, MetricType } from "./types";

export async function getRecentMetrics(
  supabase: SupabaseClient,
  userId: string,
  days = 30
): Promise<Record<MetricType, BodyMetricPoint[]>> {
  const since = new Date();
  since.setDate(since.getDate() - days);
  const sinceStr = since.toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("body_metrics")
    .select("metric_type, recorded_at, value, source")
    .eq("user_id", userId)
    .gte("recorded_at", sinceStr)
    .order("recorded_at", { ascending: true });

  const grouped = {} as Record<MetricType, BodyMetricPoint[]>;
  if (error || !data) return grouped;

  for (const row of data as { metric_type: MetricType; recorded_at: string; value: number; source: BodyMetricPoint["source"] }[]) {
    if (!grouped[row.metric_type]) grouped[row.metric_type] = [];
    grouped[row.metric_type].push({ recorded_at: row.recorded_at, value: Number(row.value), source: row.source });
  }
  return grouped;
}

export function latestAndDelta(points: BodyMetricPoint[] | undefined): {
  latest: number | null;
  deltaVs7d: number | null;
} {
  if (!points || points.length === 0) return { latest: null, deltaVs7d: null };
  const latest = points[points.length - 1].value;
  if (points.length < 2) return { latest, deltaVs7d: null };

  // Nearest reading to ~7 days before the latest one, for the delta.
  const latestDate = new Date(points[points.length - 1].recorded_at).getTime();
  const targetDate = latestDate - 7 * 24 * 60 * 60 * 1000;
  let closest = points[0];
  let closestDiff = Math.abs(new Date(points[0].recorded_at).getTime() - targetDate);
  for (const p of points) {
    const diff = Math.abs(new Date(p.recorded_at).getTime() - targetDate);
    if (diff < closestDiff) {
      closest = p;
      closestDiff = diff;
    }
  }
  if (closest === points[points.length - 1]) return { latest, deltaVs7d: null };
  return { latest, deltaVs7d: Number((latest - closest.value).toFixed(1)) };
}
