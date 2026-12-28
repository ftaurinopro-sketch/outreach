-- Android Health Connect as a second platform-health source, alongside Apple
-- Health — same per-user bearer-token ingest pattern (see
-- src/app/api/connections/android-health/{token,ingest}/route.ts), fed by a
-- companion Android app instead of an Apple Shortcut (Health Connect has no
-- Shortcuts-equivalent automation surface).

alter table connected_accounts drop constraint if exists connected_accounts_provider_check;
alter table connected_accounts add constraint connected_accounts_provider_check
  check (provider in ('hevy', 'strava', 'garmin', 'apple_health', 'android_health'));

alter table body_metrics drop constraint if exists body_metrics_source_check;
alter table body_metrics add constraint body_metrics_source_check
  check (source in ('manual', 'hevy', 'strava', 'garmin', 'apple_health', 'android_health'));

alter table program_push_log drop constraint if exists program_push_log_provider_check;
-- program_push_log is unaffected (only hevy/garmin push programs) — left as is.
alter table program_push_log add constraint program_push_log_provider_check
  check (provider in ('hevy', 'garmin'));
