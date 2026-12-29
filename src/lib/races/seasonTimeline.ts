import type { RaceRow } from "./types";

// A continuous periodization timeline spanning every race in scope, not one
// isolated bar per race — recovery after one race flows into the buildup
// for the next, the way a real season actually reads.
export type TimelinePhaseKey = "rebuild" | "base" | "build" | "peak" | "taper";

export const PHASE_LABELS: Record<TimelinePhaseKey, string> = {
  rebuild: "Rebuild",
  base: "Base",
  build: "Build",
  peak: "Peak",
  taper: "Taper",
};

// Opacity ramp (same hue throughout) so intensity reads as a gradient
// toward race day, cheapest way to encode "closer to competition" without
// a second color scale.
export const PHASE_OPACITY: Record<TimelinePhaseKey, number> = {
  rebuild: 0.22,
  base: 0.4,
  build: 0.58,
  peak: 0.78,
  taper: 1,
};

const REBUILD_DAYS = 10;
const IDEAL = { taper: 14, peak: 14, build: 28, base: 56 } as const;
const IDEAL_BUILDUP_DAYS = IDEAL.taper + IDEAL.peak + IDEAL.build + IDEAL.base; // 112

export type TimelineSegment = { key: TimelinePhaseKey; start: Date; end: Date };
export type TimelineRaceMarker = { race: RaceRow; date: Date; position: number };
export type MonthTick = { label: string; position: number };

export type SeasonTimelineData = {
  start: Date;
  end: Date;
  segments: TimelineSegment[];
  races: TimelineRaceMarker[];
  todayPosition: number | null;
  monthTicks: MonthTick[];
};

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}
function diffDays(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / 86400000);
}

// Lays down taper/peak/build/base counting back from `raceDate`, never
// crossing `earliestStart`. When the gap is too short for the ideal 112
// days, base is truncated first (it's the most elastic phase), then build —
// taper and peak are the last to give, since racing under-tapered is worse
// than racing under-based.
function buildupSegments(raceDate: Date, earliestStart: Date): TimelineSegment[] {
  const available = Math.max(0, diffDays(earliestStart, raceDate));
  const scale = available >= IDEAL_BUILDUP_DAYS ? 1 : available / IDEAL_BUILDUP_DAYS;

  const taper = available >= IDEAL.taper ? IDEAL.taper : available;
  let remaining = available - taper;
  const peak = Math.min(IDEAL.peak, remaining);
  remaining -= peak;
  const build = Math.min(scale >= 1 ? IDEAL.build : Math.round(IDEAL.build * Math.max(scale, 0.3)), remaining);
  remaining -= build;
  const base = remaining;

  const segments: TimelineSegment[] = [];
  let cursor = raceDate;
  const pushBack = (key: TimelinePhaseKey, days: number) => {
    if (days <= 0) return;
    const start = addDays(cursor, -days);
    segments.unshift({ key, start, end: cursor });
    cursor = start;
  };
  pushBack("taper", taper);
  pushBack("peak", peak);
  pushBack("build", build);
  pushBack("base", base);
  return segments;
}

export function buildSeasonTimeline(races: RaceRow[], today: Date = new Date()): SeasonTimelineData | null {
  const todayMidnight = new Date(today);
  todayMidnight.setHours(0, 0, 0, 0);

  // Scope: races finished in the last 90 days (so a recent race still shows
  // its Rebuild tail) plus everything upcoming.
  const inScope = races
    .map((r) => ({ race: r, date: new Date(r.race_date) }))
    .filter(({ date }) => diffDays(date, todayMidnight) <= 90)
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  if (inScope.length === 0) return null;

  const first = inScope[0];
  const last = inScope[inScope.length - 1];
  const start = diffDays(addDays(first.date, -IDEAL_BUILDUP_DAYS), todayMidnight) < 0
    ? addDays(first.date, -IDEAL_BUILDUP_DAYS)
    : todayMidnight < first.date
      ? addDays(first.date, -IDEAL_BUILDUP_DAYS)
      : todayMidnight;
  const end = addDays(last.date > todayMidnight ? last.date : todayMidnight, 14);

  const segments: TimelineSegment[] = [];
  let boundary = start;
  for (const { date } of inScope) {
    const raceDate = date < boundary ? boundary : date;
    segments.push(...buildupSegments(raceDate, boundary));
    boundary = raceDate;
    const rebuildEnd = addDays(boundary, REBUILD_DAYS);
    if (rebuildEnd > boundary) {
      segments.push({ key: "rebuild", start: boundary, end: rebuildEnd });
      boundary = rebuildEnd;
    }
  }
  // Fill any trailing gap after the last race's rebuild with base (general
  // maintenance) so the bar never ends on blank space before `end`.
  if (boundary < end) segments.push({ key: "base", start: boundary, end });

  const totalDays = Math.max(1, diffDays(start, end));
  const position = (d: Date) => Math.min(1, Math.max(0, diffDays(start, d) / totalDays));

  const raceMarkers: TimelineRaceMarker[] = inScope.map(({ race, date }) => ({
    race,
    date,
    position: position(date),
  }));

  const monthTicks: MonthTick[] = [];
  const cursorMonth = new Date(start.getFullYear(), start.getMonth(), 1);
  while (cursorMonth <= end) {
    if (cursorMonth >= start) {
      monthTicks.push({
        label: cursorMonth.toLocaleDateString("it-IT", { month: "short" }).replace(".", ""),
        position: position(cursorMonth),
      });
    }
    cursorMonth.setMonth(cursorMonth.getMonth() + 1);
  }

  const todayPosition = todayMidnight >= start && todayMidnight <= end ? position(todayMidnight) : null;

  return { start, end, segments, races: raceMarkers, todayPosition, monthTicks };
}
