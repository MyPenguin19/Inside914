-- Internal draft route plans. No changes to bookings, pricing or mailing quantities.
create table public.campaign_route_plans (
  edition_id uuid primary key references public.editions(id) on delete cascade,
  routes jsonb not null default '[]'::jsonb check (jsonb_typeof(routes) = 'array' and jsonb_array_length(routes) <= 200),
  revision integer not null check (revision > 0),
  updated_at timestamptz not null default now(),
  updated_by uuid not null references auth.users(id) on delete restrict
);
create index campaign_route_plans_updated_by_idx on public.campaign_route_plans(updated_by);
alter table public.campaign_route_plans enable row level security;
revoke all on public.campaign_route_plans from public, anon, authenticated, service_role;
grant select on public.campaign_route_plans to authenticated, service_role;
create policy "admins read campaign route plans" on public.campaign_route_plans
  for select to authenticated using ((select private.is_admin()));

create function public.admin_save_route_plan(p_edition uuid, p_revision integer, p_routes jsonb)
returns integer language plpgsql security definer set search_path = '' as $$
declare actor uuid; edition public.editions; current_plan public.campaign_route_plans;
  r jsonb; next_revision integer;
begin
  actor := private.require_admin();
  select * into edition from public.editions where id = p_edition for update;
  if not found then raise exception using errcode='ADM02',message='campaign_not_found'; end if;
  if edition.archived_at is not null or edition.status in ('cancelled','completed','mailed') then
    raise exception using errcode='ADM02',message='route_plan_read_only';
  end if;
  if p_revision is null or p_revision < 0 or p_routes is null
    or jsonb_typeof(p_routes) <> 'array' then
    raise exception using errcode='ADM02',message='invalid_route_plan';
  end if;
  if jsonb_array_length(p_routes) > 200 or octet_length(p_routes::text) > 200000 then
    raise exception using errcode='ADM02',message='invalid_route_plan';
  end if;
  for r in select value from jsonb_array_elements(p_routes) loop
    if jsonb_typeof(r) <> 'object'
      or not r ?& array['id','zip','city','homes','businesses','fetchedAt','source']
      or r - array['id','zip','city','homes','businesses','fetchedAt','source'] <> '{}'::jsonb
      or jsonb_typeof(r->'id') <> 'string' or coalesce(r->>'id','') !~ '^[0-9]{5}[A-Z][0-9]{3}$'
      or jsonb_typeof(r->'zip') <> 'string' or coalesce(r->>'zip','') !~ '^[0-9]{5}$'
      or left(r->>'id',5) <> r->>'zip'
      or jsonb_typeof(r->'city') <> 'string' or length(r->>'city') > 120
      or jsonb_typeof(r->'homes') <> 'number' or coalesce(r->>'homes','') !~ '^[0-9]{1,6}$'
      or jsonb_typeof(r->'businesses') <> 'number' or coalesce(r->>'businesses','') !~ '^[0-9]{1,6}$'
      or jsonb_typeof(r->'fetchedAt') <> 'string' or coalesce(r->>'fetchedAt','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\.[0-9]+)?Z$'
      or jsonb_typeof(r->'source') <> 'string' or coalesce(r->>'source','') not in ('usps','snapshot') then
      raise exception using errcode='ADM02',message='invalid_route_plan';
    end if;
    if (r->>'homes')::integer > 100000 or (r->>'businesses')::integer > 100000 then
      raise exception using errcode='ADM02',message='invalid_route_plan';
    end if;
    perform (r->>'fetchedAt')::timestamptz;
  end loop;
  if (select count(distinct value->>'id') from jsonb_array_elements(p_routes)) <> jsonb_array_length(p_routes) then
    raise exception using errcode='ADM02',message='invalid_route_plan';
  end if;
  select * into current_plan from public.campaign_route_plans where edition_id = p_edition;
  -- Safe retry of a successful save, including after a lost network response.
  if current_plan.routes = p_routes and p_revision in (current_plan.revision, current_plan.revision - 1) then
    return current_plan.revision;
  end if;
  if coalesce(current_plan.revision,0) <> p_revision then
    raise exception using errcode='ADM02',message='route_plan_conflict';
  end if;
  next_revision := p_revision + 1;
  insert into public.campaign_route_plans(edition_id,routes,revision,updated_by)
    values(p_edition,p_routes,next_revision,actor)
    on conflict(edition_id) do update set routes=excluded.routes, revision=excluded.revision, updated_at=now(),updated_by=actor;
  perform private.log_event('campaign.route_plan_saved','campaign',p_edition::text,
    jsonb_build_object('revision',next_revision,'previous_routes',coalesce(current_plan.routes,'[]'::jsonb),'routes',p_routes));
  return next_revision;
end $$;
revoke all on function public.admin_save_route_plan(uuid,integer,jsonb) from public,anon,service_role;
grant execute on function public.admin_save_route_plan(uuid,integer,jsonb) to authenticated;
