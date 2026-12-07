-- Finished campaigns remain as history, but must not block a fresh campaign
-- for the same area and mailing month. Keep uniqueness for all unarchived
-- campaigns, including drafts and campaigns that are closed to reservations.
create unique index editions_active_zone_month_key
  on public.editions (zone_id, issue_month)
  where archived_at is null;

alter table public.editions
  drop constraint editions_zone_id_issue_month_key;
