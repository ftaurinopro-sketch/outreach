import { daysUntil, formatSecondsAsTime, raceTypeLabel, type RaceRow } from "@/lib/races/types";
import { SeasonTimeline } from "@/components/RaceCountdownCard";

export default function AllRacesTimeline({ races }: { races: RaceRow[] }) {
  const upcoming = races.filter((r) => daysUntil(r.race_date) >= 0).sort((a, b) => a.race_date.localeCompare(b.race_date));

  if (upcoming.length === 0) {
    return (
      <div className="mb-6 rounded-xl border border-dashed border-white/15 bg-black/25 backdrop-blur-2xl backdrop-saturate-150 p-4">
        <p className="text-sm text-[var(--foreground-muted)]">Nessuna gara in programma — aggiungine una dalla home.</p>
      </div>
    );
  }

  return (
    <div className="mb-6 space-y-4">
      {upcoming.map((race) => {
        const days = daysUntil(race.race_date);
        return (
          <div key={race.id} className="rounded-xl border border-white/10 bg-black/35 backdrop-blur-2xl backdrop-saturate-150 p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="text-sm font-semibold text-[var(--foreground)]">{race.name}</p>
              <p className="text-xs text-[var(--foreground-muted)]">
                {new Date(race.race_date).toLocaleDateString("it-IT", { day: "numeric", month: "long" })}
              </p>
            </div>
            <p className="mt-0.5 text-xs text-[var(--foreground-muted)]">
              {raceTypeLabel(race.discipline)} · {days === 0 ? "è oggi" : `tra ${days} giorni`}
              {race.goal_time_seconds ? ` · obiettivo ${formatSecondsAsTime(race.goal_time_seconds)}` : ""}
            </p>
            <SeasonTimeline daysUntilRace={days} />
          </div>
        );
      })}
    </div>
  );
}
