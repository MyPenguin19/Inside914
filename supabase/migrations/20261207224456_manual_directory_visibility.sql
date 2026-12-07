-- Visibility is independent of contact history, campaign fulfillment and payment.
-- Existing listings retain automatic paid-and-mailed eligibility by default.
alter table public.directory_profiles add column listing_override boolean not null default false;

create or replace function public.public_directory_entries()
returns table(id uuid,business_name text,description text,website text,category_id text,category_name text,areas text[])
language sql stable security definer set search_path='' as $$
 select p.id,p.business_name,p.description,p.website,p.category_id,c.name,
 coalesce(array_agg(distinct z.name order by z.name) filter(where z.name is not null),'{}'::text[])
 from public.directory_profiles p
 left join private.directory_eligible_bookings q on q.profile_id=p.id
 left join public.zones z on z.id=q.zone_id
 join public.advertising_categories c on c.id=p.category_id
 where p.listing_enabled and p.opted_in_at is not null
 and (p.listing_override or q.profile_id is not null)
 group by p.id,c.name order by p.business_name,p.id;
$$;
revoke all on function public.public_directory_entries() from public,anon,authenticated;
grant execute on function public.public_directory_entries() to anon,authenticated,service_role;

-- Keep the previous RPC for deployed clients. This version accepts an explicit
-- visibility mode; it never updates reservations, invoices, contacts or memberships.
create function public.admin_save_directory_listing(p_id uuid,p_business_name text,p_description text,p_website text,p_category_id text,p_visibility text,p_consent boolean,p_note text)
returns text language plpgsql security definer set search_path='' as $$
declare previous public.directory_profiles; previous_visibility text;
begin
 perform private.require_admin();
 select * into previous from public.directory_profiles where id=p_id for update;
 if not found then raise exception 'directory_company_missing'; end if;
 if coalesce(length(btrim(p_note)),0) not between 1 and 1000
  or coalesce(length(btrim(p_business_name)),0) not between 1 and 120
  or p_description is null or length(p_description)>600
  or p_visibility is null or p_visibility not in ('automatic','listed','hidden')
  or p_consent is null
  or not private.directory_website_is_safe(nullif(btrim(p_website),''))
  then raise exception 'invalid_directory_details'; end if;
 if p_visibility='listed' and not p_consent then raise exception 'directory_consent_required'; end if;
 previous_visibility:=case when not previous.listing_enabled then 'hidden' when previous.listing_override then 'listed' else 'automatic' end;
 update public.directory_profiles set business_name=btrim(p_business_name),description=btrim(p_description),
  website=nullif(btrim(p_website),''),category_id=p_category_id,
  listing_enabled=p_visibility<>'hidden',listing_override=p_visibility='listed',
  opted_in_at=case when p_consent then coalesce(opted_in_at,now()) else null end,updated_at=now()
 where id=p_id;
 perform private.log_event('directory.updated','directory_profile',p_id::text,
  jsonb_build_object('previous_visibility',previous_visibility,'visibility',p_visibility,
   'previous_consent',previous.opted_in_at is not null,'consent',p_consent,'note',btrim(p_note)));
 return 'saved';
end $$;
revoke all on function public.admin_save_directory_listing(uuid,text,text,text,text,text,boolean,text) from public,anon,authenticated;
grant execute on function public.admin_save_directory_listing(uuid,text,text,text,text,text,boolean,text) to authenticated;
notify pgrst,'reload schema';
