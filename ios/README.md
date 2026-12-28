# Athlete OS Health Sync — iOS companion app

Replaces the old "build an Apple Shortcut by hand" approach entirely. This is
a real, native SwiftUI app that reads straight from HealthKit (the Health
app) and syncs to Athlete OS in the background — same shape as the Android
companion app (`../android/`), just for HealthKit instead of Health Connect.

## What it does

1. **Sign in with Google** — a native Google OAuth flow (`AuthenticationServices`,
   no third-party SDK), the same Google account used on the website. The
   resulting Google ID token is exchanged for a real Supabase session
   (`SupabaseAuthApi.swift`), stored in the Keychain (`TokenStore.swift`) —
   no per-app token to generate or paste anywhere.
2. **Reads HealthKit** (`HealthKitManager.swift`): weight, body fat %, resting
   heart rate, HRV, step count (today's total) and VO2 max. For each, it
   takes the single most recent sample rather than assuming one exists for
   "today" — a watch can take a while to sync.
3. **Sends to Athlete OS**: `POST /api/connections/ios-health/ingest` with
   `Authorization: Bearer <supabase access token>`. The server verifies the
   session and upserts into `body_metrics`, creating the `connected_accounts`
   row itself on first sync (same pattern as `android-health`).
4. **Background sync**: a `BGAppRefreshTask` (`BackgroundSyncScheduler.swift`)
   re-runs the same sync iOS decides when to actually fire it, same as any
   background-refresh app. There's also a manual "Sincronizza ora" button.

## Known gaps

- **sleep_hours is not implemented.** HealthKit models sleep as category
  samples with several stages (`asleepCore`, `asleepDeep`, `asleepREM`,
  `inBed`, `awake`) that need real aggregation, not a single quantity read
  like the other metrics. Left out rather than guessed at — can be added
  later.
- **Not tested on a real device.** Written without an iPhone or paid Apple
  Developer account available to actually run it end-to-end. It does build
  and launch cleanly in the iOS Simulator (verified with `xcodebuild` and
  `simctl`), including the "Accedi con Google" flow failing gracefully with
  a clear message when the Google Client ID isn't configured yet — but
  HealthKit has no real sample data in the Simulator, and the Google sign-in
  flow itself needs the one-time setup below before it can complete anywhere.
- **"Esci" only clears the local Keychain session** — it doesn't revoke the
  Supabase refresh token server-side.
- No SPM/CocoaPods dependencies by design — only Apple's own frameworks
  (HealthKit, AuthenticationServices, BackgroundTasks, Security, SwiftUI).
  Keeps the Xcode project simple to open and build with nothing to resolve.

## One-time setup (before this can sign in for real)

Google requires every native app to use its own OAuth client ID — the "Web
application" client the website/Supabase already use can't be used here
because Google only allows a custom URL-scheme redirect (what a native app
needs, having no server of its own) on an installed-app client type, not a
Web one.

1. **Google Cloud Console** → APIs & Services → Credentials → Create
   Credentials → OAuth client ID → type **iOS** → Bundle ID
   `com.athleteos.healthsync`. Copy the generated Client ID
   (`XXXX.apps.googleusercontent.com`).
2. In **`GoogleAuth.swift`**, replace the two placeholder constants:
   - `GOOGLE_IOS_CLIENT_ID` → the Client ID from step 1.
   - `GOOGLE_IOS_REVERSED_CLIENT_ID` → the same ID with its parts reversed,
     e.g. `XXXX.apps.googleusercontent.com` → `com.googleusercontent.apps.XXXX`.
3. In **`Info.plist`**, under `CFBundleURLTypes` → `CFBundleURLSchemes`,
   replace `com.googleusercontent.apps.REPLACE_WITH_IOS_CLIENT_ID` with the
   same reversed Client ID from step 2.
4. **Supabase Dashboard** → Authentication → Providers → Google → add the new
   iOS Client ID (from step 1) to **Authorized Client IDs** (as well as, not
   instead of, the existing Web client ID — the ID token's audience is this
   new iOS client, so Supabase needs to be told to trust it too).

## Building and installing

1. Open `ios/AthleteOSHealthSync/AthleteOSHealthSync.xcodeproj` in Xcode on a
   Mac.
2. Select the `AthleteOSHealthSync` target → **Signing & Capabilities** →
   pick your own Apple ID under Team (a free, no-cost personal team works for
   installing on your own device — Xcode re-signs it every 7 days, so you'll
   need to reopen and rebuild roughly weekly). If Xcode refuses to enable the
   HealthKit capability with a free account, that specific entitlement may
   need a paid Apple Developer Program membership ($99/yr) — try the free
   route first, it usually works for personal device installs.
3. Connect your iPhone, select it as the run destination (not a Simulator —
   HealthKit has no real data there), and run. First launch asks you to sign
   in with Google, then to grant Health access.
