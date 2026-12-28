# Athlete OS Health Sync (Android companion app)

Reads weight, resting heart rate, HRV, steps and VO2 max from **Health
Connect** and sends them to Athlete OS, the same way the iOS Apple Shortcut
does for Apple Health. Health Connect has no Shortcuts-equivalent automation
surface, so this exists as a small installed app instead of a downloadable
file.

## Status: unverified first version

Written without an Android device or emulator available in that session —
there was no way to compile or run it before shipping. The architecture and
APIs are written in good faith from the public Health Connect / Jetpack docs,
but:

- Dependency versions in `app/build.gradle.kts` (Health Connect client,
  Compose BOM, WorkManager, DataStore) may be a little behind by the time you
  open this — Android Studio will flag any that no longer resolve; bump them
  to current stable.
- The Gradle wrapper jar itself isn't included (binary files don't travel
  well through this channel) — open the project in Android Studio and let it
  regenerate the wrapper, or run `gradle wrapper` once if you have a system
  Gradle install.
- If something doesn't compile or behave as described, that's expected for a
  first pass with no device to check it against — fixing it from a build
  error or a screenshot is quick.

## What it does

1. You tap "Accedi con Google" and pick the same Google account you use to
   sign in to Athlete OS on the web — no token to generate or paste. This
   uses Credential Manager (`GoogleAuth.kt`) to get a Google ID token, then
   exchanges it for a real Supabase session (`SupabaseAuthApi.kt`) via
   Supabase's `signInWithIdToken` flow — the exact same account, since both
   the website and the app authenticate against the same Supabase project's
   Google provider.
2. You grant Health Connect read permissions for weight, resting heart rate,
   heart-rate variability, steps and VO2 max.
3. "Sincronizza ora" reads the last 2 days of each metric and POSTs them to
   `/api/connections/android-health/ingest`, authenticated with the Supabase
   session's access token (refreshed automatically when it's close to
   expiring — see `TokenStore.getValidAccessToken`). The server verifies that
   token the same way any authenticated API route does (`auth.getUser`), and
   creates the `connected_accounts` row itself on first successful sync —
   there's no separate "connect" step on the website.
4. The daily-sync switch schedules a `WorkManager` periodic job (every 24h,
   requires network) that does the same thing in the background.

The Google Web Client ID and the Supabase project URL/publishable key are
hardcoded in `GoogleAuth.kt` / `SupabaseAuthApi.kt` — all public, client-safe
identifiers (not secrets), matching Supabase's own Google provider config.

Health Connect's HRV record is **RMSSD**, not Apple HealthKit's **SDNN** —
a different computation of the same underlying signal, stored in the same
`hrv_ms` slot since the server doesn't track which algorithm produced it.
Worth knowing if you ever compare the two side by side.

## Building it

1. Open the `android/` folder in Android Studio (not the repo root — this is
   a separate Gradle project, deliberately not wired into the Next.js app's
   own tooling).
2. Let it sync Gradle, resolve dependencies, and fix any version it flags.
3. Health Connect must be installed on the test device (built in on Android
   14+, a separate Play Store app on older versions) — the Play Store
   listing is "Health Connect by Android".
4. Run on a device or emulator with Health Connect data in it (the emulator
   needs the Health Connect app sideloaded and some sample data entered by
   hand; a real phone with real health data is the easier path to test this
   on).
5. `applicationId` is `com.athleteos.healthsync` — change it if you want a
   different package name, and update
   `AndroidManifest.xml`'s activity-alias references to match if you rename
   the package.

## Known gaps, not yet done

- No retry/backoff tuning beyond WorkManager's defaults beyond a basic linear
  backoff.
- No icon/branding beyond a placeholder adaptive icon.
- Sign-out ("Esci") only clears the local session; it doesn't revoke the
  Supabase refresh token server-side (same as closing a browser tab without
  "Sign out everywhere" — the old session stays valid until it naturally
  expires if the device isn't online to refresh it again).
