-- Directory opt-in is separate from reservation/payment consent. Nothing is published
-- until a real reservation has both a verified payment and a mailed campaign.
alter table public.booking_contacts add column directory_opt_in_at timestamptz;

create function private.directory_website_is_safe(p_url text) returns boolean
language sql immutable set search_path='' as $$
 select p_url is null or (length(p_url)<=2000 and p_url ~ '^https?://[A-Za-z0-9][A-Za-z0-9.-]+\.[A-Za-z]{2,63}(:[0-9]{1,5})?([/?#][^[:space:]<>]*)?$');
$$;
revoke all on function private.directory_website_is_safe(text) from public,anon,authenticated;

create table public.directory_profiles (
 id uuid primary key default gen_random_uuid(),
 identity_key text not null unique,
 business_name text not null check(length(btrim(business_name)) between 1 and 120),
 contact_name text not null, email text not null, phone text not null,
 category_id text not null references public.advertising_categories(id),
 website text check(private.directory_website_is_safe(website)),
 description text not null default '' check(length(description)<=600),
 opted_in_at timestamptz,
 listing_enabled boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.directory_memberships (
 booking_id uuid primary key references public.bookings(id) on delete cascade,
 profile_id uuid not null references public.directory_profiles(id) on delete cascade
);
create index directory_memberships_profile_idx on public.directory_memberships(profile_id);
create index directory_profiles_category_idx on public.directory_profiles(category_id);
alter table public.directory_profiles enable row level security;
alter table public.directory_memberships enable row level security;
revoke all on public.directory_profiles,public.directory_memberships from public,anon,authenticated;
grant select on public.directory_profiles,public.directory_memberships to authenticated;
grant all on public.directory_profiles,public.directory_memberships to service_role;
create policy "admins read directory profiles" on public.directory_profiles for select to authenticated using((select private.is_admin()));
create policy "admins read directory memberships" on public.directory_memberships for select to authenticated using((select private.is_admin()));

-- Wrap the established contact transaction; category, inventory and expiry rules stay intact.
create function public.save_invoice_cart_contact_with_directory(p_hash text,p_category_id text,p_contact jsonb,p_opt_in boolean)
returns text language plpgsql set search_path='' as $$
declare outcome text;
begin
 outcome:=public.save_invoice_cart_contact(p_hash,p_category_id,p_contact);
 if outcome<>'saved' then return outcome; end if;
 update public.booking_contacts c set directory_opt_in_at=case when p_opt_in is true then coalesce(c.directory_opt_in_at,now()) else null end
 from public.bookings b join public.reservation_carts cart on cart.id=b.cart_id
 where c.booking_id=b.id and cart.token_hash=p_hash;
 return 'saved';
end $$;
revoke all on function public.save_invoice_cart_contact_with_directory(text,text,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.save_invoice_cart_contact_with_directory(text,text,jsonb,boolean) to service_role;

create function private.register_directory_business(p_booking_id uuid) returns void
language plpgsql security definer set search_path='' as $$
declare b public.bookings; c public.booking_contacts; profile uuid; identity text;
begin
 select * into b from public.bookings where id=p_booking_id;
 if not found or b.payment_flow<>'manual_invoice' or b.is_test or b.pricing_mode<>'launch'
  or b.confirmed_at is null or b.status in ('pending','released','cancelled') then return; end if;
 select * into c from public.booking_contacts where booking_id=b.id;
 if not found then return; end if;
 identity:=lower(btrim(c.email))||chr(31)||lower(btrim(c.business_name));
 insert into public.directory_profiles(identity_key,business_name,contact_name,email,phone,category_id,website,opted_in_at)
 values(identity,c.business_name,c.contact_name,c.email,c.phone,b.category_id,
  case when private.directory_website_is_safe(c.website) then c.website else null end,c.directory_opt_in_at)
 on conflict(identity_key) do update set
  opted_in_at=coalesce(public.directory_profiles.opted_in_at,excluded.opted_in_at),updated_at=now()
 returning id into profile;
 insert into public.directory_memberships(booking_id,profile_id) values(b.id,profile) on conflict(booking_id) do nothing;
end $$;
revoke all on function private.register_directory_business(uuid) from public,anon,authenticated;

create function private.register_confirmed_directory_business() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.status='reserved' and old.status is distinct from new.status then perform private.register_directory_business(new.id); end if;
 return new;
end $$;
revoke all on function private.register_confirmed_directory_business() from public,anon,authenticated;
create trigger register_confirmed_directory_business after update of status on public.bookings
for each row execute function private.register_confirmed_directory_business();

-- These rows remain private. Eligibility is evaluated on every read, so refunds,
-- cancellations and status corrections remove public listings immediately. A second
-- completed campaign keeps an established advertiser eligible.
create view private.directory_eligible_bookings with(security_invoker=true) as
select m.profile_id,b.id booking_id,e.zone_id
from public.directory_memberships m join public.bookings b on b.id=m.booking_id
join public.editions e on e.id=b.edition_id join public.manual_invoices i on i.booking_id=b.id
where b.payment_flow='manual_invoice' and not b.is_test and b.pricing_mode='launch'
and b.confirmed_at is not null and b.status not in ('pending','released','cancelled')
and i.status='paid' and e.status in ('mailed','completed');
revoke all on private.directory_eligible_bookings from public,anon,authenticated;

-- Intentionally public, read-only projection. Never returns contact names, email,
-- phone, identity keys, booking IDs, invoice references, or private campaign data.
create function public.public_directory_entries()
returns table(id uuid,business_name text,description text,website text,category_id text,category_name text,areas text[])
language sql stable security definer set search_path='' as $$
 select p.id,p.business_name,p.description,p.website,p.category_id,c.name,
 array_agg(distinct z.name order by z.name)
 from public.directory_profiles p
 join private.directory_eligible_bookings q on q.profile_id=p.id
 join public.zones z on z.id=q.zone_id
 join public.advertising_categories c on c.id=p.category_id
 where p.listing_enabled and p.opted_in_at is not null
 group by p.id,c.name order by p.business_name,p.id;
$$;
revoke all on function public.public_directory_entries() from public,anon,authenticated;
grant execute on function public.public_directory_entries() to anon,authenticated,service_role;

create function public.admin_directory_companies() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 perform private.require_admin();
 return coalesce((select jsonb_agg(row order by row->>'business_name') from (
  select to_jsonb(p)-'identity_key' || jsonb_build_object(
   'qualified_count',(select count(*) from private.directory_eligible_bookings q where q.profile_id=p.id),
   'reservations',coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'reference',b.reference,
    'campaign',e.name,'area',z.name,'booking_status',b.status,'campaign_status',e.status,'invoice_status',i.status))
    from public.directory_memberships m join public.bookings b on b.id=m.booking_id
    join public.editions e on e.id=b.edition_id join public.zones z on z.id=e.zone_id
    left join public.manual_invoices i on i.booking_id=b.id where m.profile_id=p.id),'[]'::jsonb)
  ) row from public.directory_profiles p
 ) companies),'[]'::jsonb);
end $$;
revoke all on function public.admin_directory_companies() from public,anon,authenticated;
grant execute on function public.admin_directory_companies() to authenticated;

create function public.admin_save_directory_profile(p_id uuid,p_business_name text,p_description text,p_website text,p_category_id text,p_enabled boolean,p_consent boolean,p_note text)
returns text language plpgsql security definer set search_path='' as $$
declare previous public.directory_profiles;
begin
 perform private.require_admin();
 select * into previous from public.directory_profiles where id=p_id for update;
 if not found then raise exception 'directory_company_missing'; end if;
 if coalesce(length(btrim(p_note)),0) not between 1 and 1000
  or coalesce(length(btrim(p_business_name)),0) not between 1 and 120
  or p_description is null or length(p_description)>600
  or p_enabled is null or p_consent is null
  or not private.directory_website_is_safe(nullif(btrim(p_website),''))
  then raise exception 'invalid_directory_details'; end if;
 update public.directory_profiles set business_name=btrim(p_business_name),description=btrim(p_description),
  website=nullif(btrim(p_website),''),category_id=p_category_id,listing_enabled=p_enabled,
  opted_in_at=case when p_consent then coalesce(opted_in_at,now()) else null end,updated_at=now()
 where id=p_id;
 perform private.log_event('directory.updated','directory_profile',p_id::text,
  jsonb_build_object('previous_enabled',previous.listing_enabled,'enabled',p_enabled,
   'previous_consent',previous.opted_in_at is not null,'consent',p_consent,'note',btrim(p_note)));
 return 'saved';
end $$;
revoke all on function public.admin_save_directory_profile(uuid,text,text,text,text,boolean,boolean,text) from public,anon,authenticated;
grant execute on function public.admin_save_directory_profile(uuid,text,text,text,text,boolean,boolean,text) to authenticated;

-- Retain existing genuine confirmed businesses privately; never invent historical consent.
do $$ declare booking uuid; begin
 for booking in select id from public.bookings where payment_flow='manual_invoice' and not is_test
 and confirmed_at is not null and status not in ('pending','released','cancelled') loop
  perform private.register_directory_business(booking);
 end loop;
end $$;
notify pgrst,'reload schema';
