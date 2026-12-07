\set ON_ERROR_STOP on
begin;
create function pg_temp.assert(ok boolean,label text) returns void language plpgsql as $$
begin if ok is distinct from true then raise exception 'FAIL: %',label; end if; raise notice 'PASS: %',label; end $$;
create function pg_temp.reject(sql text,expected text) returns void language plpgsql as $$
begin
 begin execute sql; exception when others then
  if sqlstate <> expected then raise exception 'FAIL: expected %, got % (%)',expected,sqlstate,sqlerrm; end if;
  raise notice 'PASS: rejected %',expected; return;
 end;
 raise exception 'FAIL: accepted %',sql;
end $$;
create temporary table fixture(k text primary key,id uuid);
grant all on fixture to authenticated,anon;
insert into fixture values('admin',gen_random_uuid()),('zone',gen_random_uuid()),('campaign',gen_random_uuid());
create function pg_temp.f(key text) returns uuid language sql as $$select id from fixture where k=key$$;
create function pg_temp.routes() returns jsonb language sql as $$select '[{"id":"10510C001","zip":"10510","city":"Briarcliff Manor","homes":226,"businesses":60,"source":"usps","fetchedAt":"2026-12-07T12:00:00Z"}]'::jsonb$$;
insert into auth.users(id) values(pg_temp.f('admin'));
insert into admins(user_id) values(pg_temp.f('admin'));
insert into zones(id,name,slug,household_count) values(pg_temp.f('zone'),'Route fixture','route-fixture-'||pg_temp.f('zone'),5000);
insert into editions(id,zone_id,issue_month,status,artwork_deadline,target_quantity) values(pg_temp.f('campaign'),pg_temp.f('zone'),'2099-01-01','draft','2098-12-20',5000);
select set_config('request.jwt.claim.sub',pg_temp.f('admin')::text,true);
set local role authenticated;
select pg_temp.assert(public.admin_save_route_plan(pg_temp.f('campaign'),0,pg_temp.routes())=1,'initial save returns revision 1');
select pg_temp.assert((select jsonb_array_length(routes)=1 from campaign_route_plans where edition_id=pg_temp.f('campaign')),'admin reads saved plan');
select pg_temp.assert(public.admin_save_route_plan(pg_temp.f('campaign'),0,pg_temp.routes())=1,'safe retry is idempotent');
select pg_temp.assert((select count(*)=1 from admin_events where target_id=pg_temp.f('campaign')::text),'safe retry does not duplicate audit');
select pg_temp.reject(format('select admin_save_route_plan(%L,0,''[]'')',pg_temp.f('campaign')),'ADM02');
select pg_temp.reject(format('update campaign_route_plans set routes=''[]'' where edition_id=%L',pg_temp.f('campaign')),'42501');
select pg_temp.reject(format('select admin_save_route_plan(%L,1,%L)',pg_temp.f('campaign'),(pg_temp.routes()||pg_temp.routes())::text),'ADM02');
select pg_temp.reject(format('select admin_save_route_plan(%L,1,%L)',pg_temp.f('campaign'),jsonb_set(pg_temp.routes(),'{0,homes}','null')::text),'ADM02');
select pg_temp.reject(format('select admin_save_route_plan(%L,1,%L)',pg_temp.f('campaign'),jsonb_set(pg_temp.routes(),'{0,zip}','"10601"')::text),'ADM02');
select pg_temp.assert(public.admin_save_route_plan(pg_temp.f('campaign'),1,'[]')=2,'clearing the plan persists and advances revision');
select pg_temp.assert((select target_quantity=5000 from editions where id=pg_temp.f('campaign')),'saving leaves campaign quantity unchanged');
select set_config('request.jwt.claim.sub',gen_random_uuid()::text,true);
select pg_temp.assert((select count(*)=0 from campaign_route_plans),'non-admin cannot read plans');
select pg_temp.reject(format('select admin_save_route_plan(%L,2,''[]'')',pg_temp.f('campaign')),'ADM01');
set local role anon;
select pg_temp.reject('select * from campaign_route_plans','42501');
select pg_temp.reject(format('select admin_save_route_plan(%L,2,''[]'')',pg_temp.f('campaign')),'42501');
reset role;
select set_config('request.jwt.claim.sub',pg_temp.f('admin')::text,true);
update editions set status='cancelled',archived_at=now() where id=pg_temp.f('campaign');
set local role authenticated;
select pg_temp.reject(format('select admin_save_route_plan(%L,2,%L)',pg_temp.f('campaign'),pg_temp.routes()::text),'ADM02');
reset role;
select pg_temp.assert((select count(*)=2 from admin_events where target_id=pg_temp.f('campaign')::text),'only successful changes were audited');
rollback;
