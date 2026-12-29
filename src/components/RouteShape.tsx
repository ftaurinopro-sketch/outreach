const EARTH_RADIUS_M = 6371000;

function haversine(a: [number, number], b: [number, number]): number {
  const [lat1, lon1] = a;
  const [lat2, lon2] = b;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(s));
}

// Drops points from each end until at least `meters` of travel has been
// trimmed off — hides exactly where a run started/finished (home, etc.)
// while keeping the overall route shape recognizable.
function trimEnds(points: [number, number][], meters: number): [number, number][] {
  if (points.length < 4) return points;
  let start = 0;
  let acc = 0;
  while (start < points.length - 2 && acc < meters) {
    acc += haversine(points[start], points[start + 1]);
    start++;
  }
  let end = points.length - 1;
  acc = 0;
  while (end > start + 1 && acc < meters) {
    acc += haversine(points[end], points[end - 1]);
    end--;
  }
  return points.slice(start, end + 1);
}

function downsample<T>(points: T[], maxPoints: number): T[] {
  if (points.length <= maxPoints) return points;
  const step = points.length / maxPoints;
  const out: T[] = [];
  for (let i = 0; i < maxPoints; i++) out.push(points[Math.floor(i * step)]);
  return out;
}

export default function RouteShape({
  latlng,
  width = 220,
  height = 120,
  color = "var(--metric-pace)",
}: {
  latlng: [number, number][];
  width?: number;
  height?: number;
  color?: string;
}) {
  const trimmed = downsample(trimEnds(latlng, 500), 200);
  if (trimmed.length < 2) return null;

  const avgLat = trimmed.reduce((sum, p) => sum + p[0], 0) / trimmed.length;
  const cosLat = Math.cos((avgLat * Math.PI) / 180);
  const projected = trimmed.map(([lat, lng]) => [lng * cosLat, -lat] as [number, number]);

  const xs = projected.map((p) => p[0]);
  const ys = projected.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = maxX - minX || 1;
  const spanY = maxY - minY || 1;
  const padding = 10;
  const scale = Math.min((width - padding * 2) / spanX, (height - padding * 2) / spanY);

  const toScreen = ([x, y]: [number, number]): [number, number] => [
    (x - minX) * scale + (width - spanX * scale) / 2,
    (y - minY) * scale + (height - spanY * scale) / 2,
  ];

  const screenPoints = projected.map(toScreen);
  const d = screenPoints.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const [startX, startY] = screenPoints[0];
  const [endX, endY] = screenPoints[screenPoints.length - 1];

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} className="overflow-visible">
      <path d={d} fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
      <circle cx={startX} cy={startY} r={3.5} fill={color} />
      <circle cx={endX} cy={endY} r={5} fill="none" stroke={color} strokeWidth={2} />
    </svg>
  );
}
