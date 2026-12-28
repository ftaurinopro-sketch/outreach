-- Lets a sync job (Garmin pull, future re-runs of any pull-based source)
-- upsert instead of blindly inserting — without this, clicking "Sincronizza
-- ora" twice for the same day would duplicate every metric on the dashboard.
create unique index if not exists body_metrics_user_metric_date_source_uq
  on body_metrics (user_id, metric_type, recorded_at, source);
