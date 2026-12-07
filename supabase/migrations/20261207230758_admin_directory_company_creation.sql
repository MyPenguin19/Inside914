-- Reference category for the owner's Inside Diagnostics listing. No existing
-- advertiser, reservation, campaign, contact or invoice is changed.
insert into public.advertising_categories(id,name) values('asbestos-testing','Asbestos testing')
on conflict(id) do nothing;

-- A standalone directory company is not a booking or a paid advertiser.
create function public.admin_add_directory_company(p_business_name text,p_description text,p_website text,p_category_id text,p_contact_name text,p_email text,p_phone text,p_consent boolean,p_note text)
returns uuid language plpgsql security definer set search_path='' as $$
declare profile uuid; identity text;
begin
 perform private.require_admin();
 if p_consent is distinct from true then raise exception 'directory_consent_required'; end if;
 if p_contact_name is null or length(btrim(p_contact_name))>120
  or p_phone is null or length(btrim(p_phone))>40
  or p_email is null or length(btrim(p_email))>254
  or btrim(p_email) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  then raise exception 'invalid_directory_contact'; end if;
 identity:=lower(btrim(p_email))||chr(31)||lower(btrim(p_business_name));
 insert into public.directory_profiles(identity_key,business_name,contact_name,email,phone,category_id,listing_enabled)
 values(identity,btrim(p_business_name),btrim(p_contact_name),lower(btrim(p_email)),btrim(p_phone),p_category_id,false)
 on conflict(identity_key) do nothing returning id into profile;
 if not found then raise exception 'directory_company_exists'; end if;
 -- Reuse the same validated, audited visibility transaction as editing. Any
 -- failure rolls back the new company as well; no partial profile remains.
 perform public.admin_save_directory_listing(profile,p_business_name,p_description,p_website,p_category_id,'listed',p_consent,p_note);
 perform private.log_event('directory.created','directory_profile',profile::text,
  jsonb_build_object('source','admin','note',btrim(p_note)));
 return profile;
end $$;
revoke all on function public.admin_add_directory_company(text,text,text,text,text,text,text,boolean,text) from public,anon,authenticated;
grant execute on function public.admin_add_directory_company(text,text,text,text,text,text,text,boolean,text) to authenticated;
notify pgrst,'reload schema';
