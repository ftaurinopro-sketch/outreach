import { Dumbbell } from "lucide-react";

export default function ProgramsPage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center px-4 py-16 text-center">
      <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--series-blue)]/15">
        <Dumbbell className="h-6 w-6" style={{ color: "var(--series-blue)" }} />
      </span>
      <h1 className="text-lg font-semibold text-[var(--foreground)]">Programmi — in arrivo</h1>
      <p className="mt-2 max-w-sm text-sm text-[var(--foreground-muted)]">
        Qui costruirai i tuoi programmi (settimane → giorni → esercizi) a mano o caricando un PDF che verrà letto
        automaticamente, poi inviabili a Hevy e Garmin. Prossimo modulo.
      </p>
    </div>
  );
}
