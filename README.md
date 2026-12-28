# Athlete OS

Il tuo sistema operativo da atleta: dashboard corpo (recovery, peso,
composizione corporea, sonno), programmi di allenamento (scritti a mano o
caricati da PDF), collegamento a Hevy/Strava/Garmin/Apple Watch, e un
pannello super admin per invitare altri atleti.

## Stack

Next.js 16 (App Router) + TypeScript + Tailwind v4 + Supabase
(auth, Postgres, RLS) + Claude (`@anthropic-ai/sdk`, per la lettura dei PDF
dei programmi). Deploy su Vercel.

**Nota Next.js 16**: questa versione ha cambiamenti rilevanti rispetto alle
versioni precedenti (es. `middleware.ts` → `src/proxy.ts`). Prima di
modificare routing o route handler, leggi `node_modules/next/dist/docs/`.

## Setup

1. `npm install`
2. Copia `.env.local.example` in `.env.local` e compila:
   - Supabase (URL, anon key, service role key) da Project Settings → API
   - `CONNECTION_ENCRYPTION_KEY`: `openssl rand -base64 32`
   - `SUPERADMIN_EMAILS`: la tua email, per diventare super admin da subito
   - `ANTHROPIC_API_KEY`: per il parsing PDF dei programmi (modulo successivo)
   - Strava (opzionale): registra un'app su strava.com/settings/api
3. Applica le migration in `supabase/migrations/` (in ordine, dalla dashboard
   SQL editor di Supabase o via CLI) — in particolare `0019_athlete_os.sql`,
   l'ultima, che aggiunge lo schema di questo progetto.
4. `npm run dev`

## Moduli

- **Home**: dashboard corpo (recovery ring, peso/composizione/HRV/sonno/passi,
  grafico peso 30gg, stato dei dispositivi collegati). Dati da wearable o
  inseriti a mano (pulsante +).
- **Connessioni**: Hevy e Garmin via API key personale; Strava via OAuth;
  Apple Watch via un Apple Shortcut che l'atleta configura sul suo iPhone
  (HealthKit non è leggibile dal web, è l'unica via senza app nativa).
- **Programmi**: in arrivo — builder manuale + upload PDF→AI, poi invio a
  Hevy/Garmin.
- **Atleti** (solo super admin): invita nuovi atleti via email, promuovi/
  rimuovi.

## Integrazioni — cosa è davvero possibile (dicembre 2026)

- **Hevy**: API key richiede Hevy Pro lato utente finale. Supporta lettura e
  creazione routine.
- **Strava**: solo lettura (attività, non supporta l'invio di programmi
  strutturati). Livello gratuito self-serve fino a 10 atleti collegati.
- **Garmin**: personal API key gratuita per la sola lettura. L'invio
  automatico dei programmi richiede la Training API business, che va
  richiesta e approvata da Garmin (gratuita, ma con review).
- **Apple Watch**: nessuna app nativa in v1 — un Apple Shortcut sul telefono
  dell'atleta legge HealthKit e manda i dati al nostro endpoint.
