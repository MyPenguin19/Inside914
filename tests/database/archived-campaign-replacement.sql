-- Isolated local PostgreSQL only. All fixtures and reservations roll back.
\set ON_ERROR_STOP on
begin;

create function pg_temp.assert(ok boolean, label text) returns void language plpgsql as $$
begin
  if ok is distinct from true then raise exception 'FAIL: %', label; end if;
  raise notice 'PASS: %', label;
end $$;

create function pg_temp.reject(sql text, code text, label text) returns void language plpgsql as $$
begin
  begin execute sql;
  exception when others then
    if sqlstate <> code then raise exception 'FAIL: %: expected %, got % (%)', label, code, sqlstate, sqlerrm; end if;
    raise notice 'PASS: %', label;
    return;
  end;
  raise exception 'FAIL: % was accepted', label;
end $$;

create temporary table fixture(k text primary key, id uuid);
grant all on fixture to authenticated;
insert into fixture values ('admin', gen_random_uuid()), ('zone', gen_random_uuid());
insert into auth.users(id) select id from fixture where k='admin';
insert into public.admins(user_id) select id from fixture where k='admin';
insert into public.zones(id, name, slug, household_count)
  select id, 'Replacement fixture', 'replacement-fixture-'||id, 5000 from fixture where k='zone';

create function pg_temp.f(key text) returns uuid language sql as $$ select id from fixture where k=key $$;
create function pg_temp.payload() returns jsonb language sql as $$
  select jsonb_build_object('zone_id', pg_temp.f('zone'), 'name', 'January replacement fixture',
    'issue_month', '2098-01-01', 'target_quantity', 5000,
    'reservation_deadline', '2098-01-02T04:59:00Z', 'artwork_due_at', '2098-01-04T04:59:00Z',
    'mailing_window_start', '2098-01-26', 'mailing_window_end', '2098-01-27',
    'layout_template', 'amazingmail-9x6-v2', 'unit_price_cents', 44900,
    'back_unit_price_cents', 39900, 'double_price_cents', null)
$$;

select set_config('request.jwt.claim.sub', pg_temp.f('admin')::text, true);
set local role authenticated;
insert into fixture values ('original', public.admin_create_square_campaign(pg_temp.payload()));
select pg_temp.reject('select public.admin_create_square_campaign(pg_temp.payload())', 'ADM04', 'duplicate active month rejected');
select public.admin_set_campaign_status(pg_temp.f('original'), 'open');
reset role;
insert into fixture select 'hold', booking_id from public.hold_slots(
  array[(select id from public.slots where edition_id=pg_temp.f('original') and label='F1')],
  encode(extensions.gen_random_bytes(32), 'hex'), 'launch', 44900, null);
set local role authenticated;
select public.admin_set_campaign_status(pg_temp.f('original'), 'cancel');
select pg_temp.reject('select public.admin_create_square_campaign(pg_temp.payload())', 'ADM04', 'unarchived canceled campaign still owns its month');
select public.admin_archive_campaign(pg_temp.f('original'), 'ARCHIVE CAMPAIGN');
reset role;
create temporary table old_history as select to_jsonb(b) row from public.bookings b where b.id=pg_temp.f('hold');
set local role authenticated;
insert into fixture values ('replacement', public.admin_create_square_campaign(pg_temp.payload()));
select public.admin_set_campaign_status(pg_temp.f('replacement'), 'open');
select pg_temp.reject('select public.admin_create_square_campaign(pg_temp.payload())', 'ADM04', 'replacement retains duplicate protection');
select pg_temp.reject(format('select public.admin_set_campaign_status(%L,''open'')', pg_temp.f('original')), 'ADM04', 'archived campaign cannot reopen');
reset role;
select pg_temp.assert((select row from old_history)=(select to_jsonb(b) from public.bookings b where b.id=pg_temp.f('hold')), 'old reservation history unchanged');
select pg_temp.assert((select count(*)=10 from public.slots where edition_id=pg_temp.f('original')), 'old spot history retained');
select pg_temp.assert(not exists(select 1 from public.booking_slots where booking_id=pg_temp.f('hold') and released_at is null), 'old hold remains released');
select pg_temp.assert((select status='open' and archived_at is null and unit_price_cents=44900 and back_unit_price_cents=39900 from public.editions where id=pg_temp.f('replacement')), 'replacement opens with front and back prices');
select pg_temp.assert((select count(*)=6 from public.slots where edition_id=pg_temp.f('replacement') and side='front') and (select count(*)=4 from public.slots where edition_id=pg_temp.f('replacement') and side='back'), 'replacement has six front and four back spots');
select pg_temp.assert((select count(*)=2 from public.admin_events where event_type='campaign.created' and target_id in(pg_temp.f('original')::text,pg_temp.f('replacement')::text)), 'both campaigns retain creation audits');
set constraints all immediate;
rollback;
