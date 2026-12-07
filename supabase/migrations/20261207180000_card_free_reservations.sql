-- New reservations use manual invoices. Historical bookings and consents are untouched.
alter table public.bookings add column payment_flow text not null default 'saved_card'
  check (payment_flow in ('saved_card','manual_invoice'));
alter table public.bookings add column is_test boolean not null default false;
alter table public.bookings drop constraint bookings_check1;
alter table public.bookings add constraint bookings_check1 check (
 status<>'reserved' or (confirmed_at is not null and reference is not null and
 (payment_flow='manual_invoice' or stripe_payment_method_id is not null))
);


insert into public.advertising_categories(id,name) values
 ('bakery','Bakery'),('coffee-shop','Coffee shop'),('pizza','Pizza'),
 ('fitness','Fitness studio'),('yoga','Yoga studio'),('pilates','Pilates studio'),
 ('beauty-salon','Beauty salon'),('barber','Barber'),('spa','Spa'),
 ('medical','Medical practice'),('chiropractic','Chiropractic'),('physical-therapy','Physical therapy'),
 ('optical','Optical'),('veterinary','Veterinary'),('insurance','Insurance'),
 ('legal','Legal services'),('accounting','Accounting'),('financial-advisor','Financial advisor'),
 ('childcare','Childcare'),('education','Tutoring and education'),('retail','Retail shop'),
 ('interior-design','Interior design'),('painting','Painting'),('general-contractor','General contractor'),
 ('windows-doors','Windows and doors'),('flooring','Flooring'),('moving','Moving services'),
 ('photography','Photography'),('event-services','Event services') on conflict(id) do nothing;

create table public.reservation_acceptances (
 booking_id uuid primary key references public.bookings(id) on delete cascade,
 category_id text not null references public.advertising_categories(id),
 amount_cents integer not null check(amount_cents>0),
 terms_version text not null, terms_text text not null,
 accepted_at timestamptz not null default now()
);
alter table public.reservation_acceptances enable row level security;
revoke all on public.reservation_acceptances from public,anon,authenticated;
grant select on public.reservation_acceptances to authenticated;
grant all on public.reservation_acceptances to service_role;
create policy "admins read reservation acceptances" on public.reservation_acceptances for select to authenticated using((select private.is_admin()));

create table public.manual_invoices (
 booking_id uuid primary key references public.bookings(id) on delete restrict,
 status text not null default 'unbilled' check(status in ('unbilled','sent','paid','void','refunded')),
 invoice_url text, invoice_reference text,
 sent_at timestamptz, paid_at timestamptz,
 updated_at timestamptz not null default now(), updated_by uuid references auth.users(id),
 note text not null default '',
 check(invoice_url is null or (length(invoice_url)<=2000 and invoice_url ~ '^https://(invoice|pay|buy)\.stripe\.com/[^[:space:]]+$')),
 check(invoice_reference is null or length(invoice_reference) between 1 and 200),
 check(length(note)<=1000)
);
alter table public.manual_invoices enable row level security;
revoke all on public.manual_invoices from public,anon,authenticated;
grant select on public.manual_invoices to authenticated;
grant all on public.manual_invoices to service_role;
create policy "admins read manual invoices" on public.manual_invoices for select to authenticated using((select private.is_admin()));

-- Reuse hold_cart exactly: same pricing validation, inventory locks, expiry and positions.
create function public.hold_invoice_cart(p_token_hash text,p_items jsonb,p_pricing_mode text,p_is_test boolean default false)
returns uuid language plpgsql set search_path='' as $$
declare c uuid;
begin
 if exists(select 1 from jsonb_array_elements(p_items) i join public.bookings b on b.edition_id=(i->>'edition_id')::uuid
   where b.status not in ('pending','released','cancelled') and b.category_id is null) then
  raise exception using errcode='CAT06',message='campaign_categories_need_review';
 end if;
 c:=public.hold_cart(p_token_hash,p_items,p_pricing_mode);
 update public.bookings set payment_flow='manual_invoice',is_test=p_is_test where cart_id=c;
 return c;
end $$;
revoke all on function public.hold_invoice_cart(text,jsonb,text,boolean) from public,anon,authenticated;
grant execute on function public.hold_invoice_cart(text,jsonb,text,boolean) to service_role;

create or replace function private.guard_booking_category_identity()
returns trigger language plpgsql set search_path='' as $$
begin
 if old.category_id is not null and (new.category_id is distinct from old.category_id or new.edition_id<>old.edition_id)
  and not (old.payment_flow='manual_invoice' and old.status='pending' and new.status='pending' and new.edition_id=old.edition_id) then
  raise exception using errcode='CAT02',message='reservation_category_is_immutable';
 end if;
 if old.category_id is null and new.category_id is not null and old.status<>'pending' and not private.is_admin() then
  raise exception using errcode='CAT02',message='category_requires_pending_hold';
 end if;
 if old.category_id is not null and old.status in ('released','cancelled') and new.status not in ('released','cancelled') then
  raise exception using errcode='CAT02',message='ended_category_reservation_cannot_reopen';
 end if;
 return new;
end $$;

-- All affected slots are locked first, matching hold/change-position lock order. This also
-- serializes contact claims and confirmations for a postcard, including initially empty sets.
create function public.save_invoice_cart_contact(p_hash text,p_category_id text,p_contact jsonb)
returns text language plpgsql set search_path='' as $$
declare c uuid; es uuid[]; category_name text;
begin
 select id into c from public.reservation_carts where token_hash=p_hash;
 if c is null then return 'no_hold'; end if;
 select array_agg(distinct edition_id) into es from public.bookings where cart_id=c;
 perform 1 from public.slots where edition_id=any(es) order by id for update;
 perform 1 from public.editions where id=any(es) order by id for share;
 perform 1 from public.reservation_carts where id=c for update;
 perform 1 from public.bookings where cart_id=c or (edition_id=any(es) and category_id=p_category_id) order by id for update;
 if not exists(select 1 from public.bookings where cart_id=c) or exists(select 1 from public.bookings where cart_id=c and
   (payment_flow<>'manual_invoice' or status<>'pending' or hold_expires_at is null or hold_expires_at<=clock_timestamp() or not private.edition_is_bookable(edition_id))) then return 'hold_expired'; end if;
 select name into category_name from public.advertising_categories where id=p_category_id;
 if category_name is null then return 'invalid_category'; end if;
 if coalesce(length(btrim(p_contact->>'businessName')),0) not between 1 and 120
  or coalesce(length(btrim(p_contact->>'contactName')),0) not between 1 and 120
  or coalesce(p_contact->>'email','') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  or length(p_contact->>'email')>254 or coalesce(p_contact->>'phone','') !~ '^\+1[2-9][0-9]{2}[2-9][0-9]{6}$'
  then return 'contact_missing'; end if;
 update public.bookings set status='released',updated_at=now() where edition_id=any(es) and category_id=p_category_id
  and status='pending' and hold_expires_at<=clock_timestamp() and cart_id is distinct from c;
 if exists(select 1 from public.bookings where edition_id=any(es) and cart_id is distinct from c and status not in ('released','cancelled') and category_id=p_category_id) then return 'category_unavailable'; end if;
 if exists(select 1 from public.bookings where edition_id=any(es) and status not in ('pending','released','cancelled') and category_id is null) then return 'campaign_categories_need_review'; end if;
 update public.bookings set category_id=p_category_id,updated_at=now() where cart_id=c;
 insert into public.booking_contacts(booking_id,business_name,contact_name,email,phone,website,category)
 select id,btrim(p_contact->>'businessName'),btrim(p_contact->>'contactName'),lower(btrim(p_contact->>'email')),p_contact->>'phone',nullif(p_contact->>'website',''),category_name from public.bookings where cart_id=c
 on conflict(booking_id) do update set business_name=excluded.business_name,contact_name=excluded.contact_name,
  email=excluded.email,phone=excluded.phone,website=excluded.website,category=excluded.category;
 return 'saved';
end $$;
revoke all on function public.save_invoice_cart_contact(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.save_invoice_cart_contact(text,text,jsonb) to service_role;

create function public.confirm_invoice_cart(p_hash text,p_references jsonb,p_terms_version text,p_terms_text text,p_amounts jsonb)
returns text language plpgsql set search_path='' as $$
declare c uuid; es uuid[]; b public.bookings; e uuid;
begin
 select id into c from public.reservation_carts where token_hash=p_hash;
 if c is null then return 'no_hold'; end if;
 select array_agg(distinct edition_id) into es from public.bookings where cart_id=c;
 perform 1 from public.slots where edition_id=any(es) order by id for update;
 perform 1 from public.editions where id=any(es) order by id for share;
 perform 1 from public.reservation_carts where id=c for update;
 perform 1 from public.bookings where cart_id=c order by id for update;
 if not exists(select 1 from public.bookings where cart_id=c) or exists(select 1 from public.bookings where cart_id=c and payment_flow<>'manual_invoice') then return 'not_pending'; end if;
 if not exists(select 1 from public.bookings where cart_id=c and status<>'reserved') then return 'already_confirmed'; end if;
 if p_terms_version is distinct from '2026-12-07-invoice-1' or coalesce(length(p_terms_text),0) not between 50 and 10000 then return 'consent_missing'; end if;
 for b in select * from public.bookings where cart_id=c loop
  if b.status<>'pending' then return 'not_pending'; end if;
  if b.hold_expires_at is null or b.hold_expires_at<=clock_timestamp() then return 'hold_expired'; end if;
  if not private.edition_is_bookable(b.edition_id) then return 'edition_closed'; end if;
  if b.category_id is null then return 'category_required'; end if;
  if exists(select 1 from public.bookings where edition_id=b.edition_id and status not in ('pending','released','cancelled') and category_id is null) then return 'campaign_categories_need_review'; end if;
  if (select count(*) from public.booking_slots where booking_id=b.id and released_at is null)<>1 then return 'inventory_lost'; end if;
  if not private.square_cart_artwork_ready(c) then return 'artwork_missing'; end if;
  if not exists(select 1 from public.booking_contacts where booking_id=b.id and nullif(btrim(phone),'') is not null and nullif(btrim(email),'') is not null) then return 'contact_missing'; end if;
  if (p_amounts->>b.id::text)::integer is distinct from b.price_cents then return 'terms_changed'; end if;
  if coalesce(p_references->>b.id::text,'') !~ '^IN914-[A-HJ-NP-Z2-9]{6}$' then raise exception 'invalid_reference'; end if;
 end loop;
 insert into public.reservation_acceptances(booking_id,category_id,amount_cents,terms_version,terms_text)
 select id,category_id,price_cents,p_terms_version,p_terms_text from public.bookings where cart_id=c;
 insert into public.manual_invoices(booking_id) select id from public.bookings where cart_id=c;
 update public.bookings set status='reserved',reference=p_references->>id::text,confirmed_at=now(),hold_expires_at=null,updated_at=now() where cart_id=c;
 insert into public.email_outbox(booking_id,kind) select id,'reservation_confirmed' from public.bookings where cart_id=c on conflict(booking_id,kind) do nothing;
 foreach e in array es loop
  if (select count(*) from public.bookings where edition_id=e and status not in ('pending','released','cancelled'))=10 then
   insert into public.operational_alerts(logical_key,kind,title,href) values
    ('full:'||e,'preparation','Postcard full: 10 businesses reserved. Send invoices and track payments.','/admin/payments?campaign='||e)
    on conflict(logical_key) do update set resolved_at=null;
  end if;
 end loop;
 return 'confirmed';
end $$;
revoke all on function public.confirm_invoice_cart(text,jsonb,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.confirm_invoice_cart(text,jsonb,text,text,jsonb) to service_role;

create function private.guard_manual_reservation() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='UPDATE' and old.payment_flow='manual_invoice' and new.payment_flow<>old.payment_flow then raise exception 'payment_flow_is_fixed'; end if;
 if new.payment_flow='manual_invoice' then
  if new.stripe_customer_id is not null or new.stripe_setup_intent_id is not null or new.stripe_payment_method_id is not null then raise exception 'manual_reservation_has_no_saved_card'; end if;
  if new.status not in ('pending','released','cancelled') and (new.category_id is null or not exists(
   select 1 from public.reservation_acceptances where booking_id=new.id and amount_cents=new.price_cents and category_id=new.category_id)) then raise exception 'reservation_acceptance_required'; end if;
  if new.status in ('released','cancelled') and exists(select 1 from public.manual_invoices where booking_id=new.id and status in ('sent','paid')) then raise exception 'void_or_refund_invoice_before_cancellation'; end if;
 end if;
 return new;
end $$;
revoke all on function private.guard_manual_reservation() from public,anon,authenticated;
create trigger guard_manual_reservation before insert or update on public.bookings for each row execute function private.guard_manual_reservation();

create function public.admin_record_manual_invoice(p_booking_id uuid,p_status text,p_url text,p_reference text,p_note text)
returns text language plpgsql security definer set search_path='' as $$
declare b public.bookings; inv public.manual_invoices; e uuid;
begin
 perform private.require_admin();
 select edition_id into e from public.bookings where id=p_booking_id;
 perform 1 from public.slots where edition_id=e order by id for update;
 perform 1 from public.editions where id=e for share;
 select * into b from public.bookings where id=p_booking_id for update;
 if not found or b.payment_flow<>'manual_invoice' or b.status in ('pending','released','cancelled') then raise exception 'invoice_reservation_unavailable'; end if;
 select * into inv from public.manual_invoices where booking_id=b.id for update;
 if not found then raise exception 'invoice_record_missing'; end if;
 if p_status not in ('unbilled','sent','paid','void','refunded') or coalesce(length(btrim(p_note)),0) not between 1 and 1000 then raise exception 'invoice_note_required'; end if;
 if p_status in ('sent','paid') and nullif(btrim(p_url),'') is null and nullif(btrim(p_reference),'') is null then raise exception 'invoice_reference_required'; end if;
 if p_status='sent' and inv.status<>'sent' and (select count(*) from public.bookings where edition_id=e and status not in ('pending','released','cancelled'))<>10 then raise exception 'campaign_not_full'; end if;
 if inv.status='paid' and p_status not in ('paid','refunded') then raise exception 'record_refund_required'; end if;
 if p_status='refunded' and inv.status not in ('paid','refunded') then raise exception 'invoice_not_paid'; end if;
 if p_status='paid' and inv.status not in ('sent','paid') then raise exception 'mark_invoice_sent_first'; end if;
 update public.manual_invoices set status=p_status,invoice_url=nullif(btrim(p_url),''),invoice_reference=nullif(btrim(p_reference),''),
  sent_at=case when p_status in ('sent','paid') then coalesce(sent_at,now()) else sent_at end,
  paid_at=case when p_status='paid' then coalesce(paid_at,now()) else paid_at end,
  note=btrim(p_note),updated_at=now(),updated_by=auth.uid() where booking_id=b.id;
 perform private.log_event('invoice.manually_recorded','booking',b.id::text,jsonb_build_object('previous_status',inv.status,'status',p_status,'amount_cents',b.price_cents));
 return 'done';
end $$;
revoke all on function public.admin_record_manual_invoice(uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.admin_record_manual_invoice(uuid,text,text,text,text) to authenticated;

create function public.admin_classify_business(p_booking_id uuid,p_category_id text) returns text
language plpgsql security definer set search_path='' as $$
declare b public.bookings;
begin
 perform private.require_admin();
 select * into b from public.bookings where id=p_booking_id for update;
 if not found or b.category_id is not null or b.status in ('pending','released','cancelled') then raise exception 'category_classification_unavailable'; end if;
 update public.bookings set category_id=p_category_id where id=b.id;
 update public.booking_contacts set category=(select name from public.advertising_categories where id=p_category_id) where booking_id=b.id;
 perform private.log_event('booking.category_classified','booking',b.id::text,jsonb_build_object('category_id',p_category_id));
 return 'done';
end $$;
revoke all on function public.admin_classify_business(uuid,text) from public,anon,authenticated;
grant execute on function public.admin_classify_business(uuid,text) to authenticated;

-- Campaign prices affect new holds only. Immutable booking price snapshots are retained.
alter table public.editions alter column unit_price_cents set default 44900;
alter table public.editions alter column back_unit_price_cents set default 39900;
update public.editions set unit_price_cents=44900,back_unit_price_cents=39900,updated_at=now()
 where product_model='square_v1' and archived_at is null and status in ('draft','open','closed');

CREATE OR REPLACE FUNCTION public.admin_create_square_campaign(p jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_id uuid;
begin
 perform private.require_admin();
 if coalesce((p->>'unit_price_cents')::integer,0) not between 1 and 99999999 or coalesce((p->>'back_unit_price_cents')::integer,39900) not between 1 and 99999999 or p->>'double_price_cents' is not null
  or private.square_slots(p->>'layout_template') is null then
  raise exception using errcode='MVP01',message='invalid_square_price';
 end if;
 v_id:=public.admin_create_campaign(p,private.square_slots(p->>'layout_template'));
 update public.editions set product_model='square_v1',category_exclusivity=false,back_unit_price_cents=coalesce((p->>'back_unit_price_cents')::integer,39900) where id=v_id;
 perform private.log_event('campaign.square_product','campaign',v_id::text,jsonb_build_object('price_cents',(p->>'unit_price_cents')::integer,'back_price_cents',coalesce((p->>'back_unit_price_cents')::integer,39900),'paid_positions',10));
 return v_id;
end $function$

;

CREATE OR REPLACE FUNCTION private.square_mail_ready(p_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
 select exists(select 1 from public.editions e join private.approved_layout_templates t on t.template_key=e.layout_template
 where e.id=p_id and e.product_model='square_v1' and e.status in('approved_to_print','printed','mailed','completed')
 and e.reservations_paused_at is null and e.mailing_window_start is not null and e.mailing_window_end>=e.mailing_window_start)
 and (select count(*)=10 from public.slots where edition_id=p_id and blocked_at is null)
 and (select count(*)=10 from public.bookings where edition_id=p_id and status not in('pending','released','cancelled'))
 and (select count(distinct bs.slot_id)=10 from public.bookings b join public.booking_slots bs on bs.booking_id=b.id and bs.released_at is null
 join public.slots s on s.id=bs.slot_id and s.edition_id=p_id and s.blocked_at is null
 join public.booking_artwork a on a.booking_id=b.id
 left join public.manual_invoices inv on inv.booking_id=b.id
 left join public.zone_charges c on c.booking_id=b.id and c.edition_id=p_id
 where b.edition_id=p_id and b.status not in ('pending','released','cancelled') and b.price_cents>0 and b.size='standard' and b.flagged_at is null

 and a.status='ready' and a.review_status='approved' and private.artwork_print_resolution(a)
 and ((b.payment_flow='manual_invoice' and inv.status='paid' and not b.is_test and exists(select 1 from public.reservation_acceptances ra where ra.booking_id=b.id and ra.amount_cents=b.price_cents))
 or (b.payment_flow='saved_card' and b.status='charged' and c.status='succeeded' and c.amount_cents=b.price_cents and c.payment_intent_id is not null
 and exists(select 1 from public.payment_consents pc where pc.id=c.consent_id and pc.booking_id=b.id and pc.amount_cents=b.price_cents and pc.currency='usd' and pc.terms_version='square-zones-v1'))))
 and private.current_square_proof(p_id)
$function$

;
