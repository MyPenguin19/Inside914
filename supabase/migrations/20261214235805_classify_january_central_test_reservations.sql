-- One-time metadata correction for the owner's ten January 2027 fixtures.
-- Never infer test status from the business name alone. Only the reviewed set of
-- (booking ID, name, position) is eligible. No effect in a fresh or unrelated DB.
-- Cancellation and slot release remain separate authenticated admin actions.
do $cleanup$
declare
  campaign constant uuid := '4b81ca8d-f8a2-4471-86b6-1ce4cd58da55';
  expected constant text := '836ceea29dee296923c3b4b97e91f489ad8e108123e37892eee8b412d76c8d2e';
  matched uuid[];
  fingerprint text;
  changed integer;
begin
  perform 1 from public.editions
    where id = campaign and issue_month = date '2027-01-01'
      and name = 'Central Westchester — January 2027'
    for update;
  if not found then return; end if;

  select array_agg(id), encode(sha256(convert_to(
    string_agg(id::text || '|' || business_name || '|' || label, E'\n' order by id),
    'UTF8')), 'hex')
  into matched, fingerprint
  from (
    select b.id, c.business_name, s.label
    from public.bookings b
    join public.booking_contacts c on c.booking_id = b.id
    join public.booking_slots bs on bs.booking_id = b.id and bs.released_at is null
    join public.slots s on s.id = bs.slot_id and s.edition_id = b.edition_id
    join public.manual_invoices i on i.booking_id = b.id
    where b.edition_id = campaign and b.status = 'reserved'
      and b.payment_flow = 'manual_invoice' and b.pricing_mode = 'launch'
      and not b.is_test and c.business_name like 'TEST — %'
      and b.stripe_customer_id is null and b.stripe_payment_method_id is null
      and b.stripe_setup_intent_id is null and i.status = 'unbilled'
      and i.invoice_url is null and i.invoice_reference is null
      and i.sent_at is null and i.paid_at is null
      and not exists (select 1 from public.zone_charges z where z.booking_id = b.id)
      and not exists (select 1 from public.printer_order_events p where p.edition_id = campaign)
    order by b.id for update of b, c, bs, i
  ) candidates;

  if matched is null then return; end if;
  if cardinality(matched) <> 10 or fingerprint is distinct from expected then
    raise exception 'Central test reservation set changed. No records reclassified.';
  end if;

  with corrected as (
    update public.bookings set is_test = true, updated_at = now()
    where edition_id = campaign and id = any(matched)
    returning id
  )
  insert into public.admin_events (event_type, target_type, target_id, details)
  select 'system.booking_classified_as_test', 'booking', id::text,
    jsonb_build_object('reason', 'Owner confirmed January Central test reservation', 'previous_is_test', false)
  from corrected;
  get diagnostics changed = row_count;
  if changed <> 10 then raise exception 'Expected ten test reservations'; end if;
end
$cleanup$;
