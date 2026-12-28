-- iOS Health (HealthKit) as a native companion app, replacing the old
-- Apple Shortcut + pasted-token flow (too fiddly to build by hand — see
-- src/app/api/connections/ios-health/ingest/route.ts and ios/). Uses the
-- same Supabase-session bearer auth as android_health, not a per-app token:
-- the app signs in with the same Google account as the website.
-- 'apple_health' is kept in both checks below only so any pre-existing rows
-- from the old scheme stay valid; nothing writes that provider/source anymore.

alter table connected_accounts drop constraint if exists connected_accounts_provider_check;
alter table connected_accounts add constraint connected_accounts_provider_check
  check (provider in ('hevy', 'strava', 'garmin', 'apple_health', 'android_health', 'ios_health'));

alter table body_metrics drop constraint if exists body_metrics_source_check;
alter table body_metrics add constraint body_metrics_source_check
  check (source in ('manual', 'hevy', 'strava', 'garmin', 'apple_health', 'android_health', 'ios_health'));
