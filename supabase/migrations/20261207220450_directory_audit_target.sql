-- Add directory edits to the existing audit ledger without changing historical rows.
alter table public.admin_events drop constraint admin_events_target_type_check;
alter table public.admin_events add constraint admin_events_target_type_check
check(target_type in ('campaign','slot','booking','artwork','evidence','zone','email_delivery','operational_alert','invitation','directory_profile'));
