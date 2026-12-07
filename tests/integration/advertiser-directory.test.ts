import { afterAll, beforeAll, expect, test, vi } from "vitest";
vi.mock("server-only",()=>({}));
import { randomBytes, randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { V2_TEMPLATE } from "@/lib/admin/layouts";
import { newReference } from "@/lib/checkout/service";
import { INVOICE_TERMS_VERSION, invoiceReservationTerms } from "@/lib/checkout/invoice-terms";
import { deleteLocalCampaignFixtures } from "./local-layout-fixture";
import { DirectoryCompany } from "@/lib/directory";
import { z } from "zod";

const client=(key:string)=>createClient<Database>(process.env.SUPABASE_URL!,key,{auth:{persistSession:false}});
const db=client(process.env.SUPABASE_SECRET_KEY!),admin=client(process.env.SUPABASE_ANON_KEY!),anon=client(process.env.SUPABASE_ANON_KEY!),ordinary=client(process.env.SUPABASE_ANON_KEY!);
const ok=<T>(r:{data:T;error:unknown})=>{expect(r.error).toBeNull();return r.data;};
const hash=()=>randomBytes(32).toString("hex");
const campaignIds:string[]=[],zoneIds:string[]=[],cartIds:string[]=[],userIds:string[]=[],emails:string[]=[];
beforeAll(async()=>{
  for(const [session,isAdmin] of [[admin,true],[ordinary,false]] as const){
    const email=`directory-admin-${randomUUID()}@example.com`,password=hash();
    const created=await db.auth.admin.createUser({email,password,email_confirm:true});expect(created.error).toBeNull();const user=created.data.user!;
    userIds.push(user.id);if(isAdmin)ok(await db.from("admins").insert({user_id:user.id}));
    expect((await session.auth.signInWithPassword({email,password})).error).toBeNull();
  }
});
afterAll(async()=>{
  if(emails.length)ok(await db.from("directory_profiles").delete().in("email",emails));
  if(campaignIds.length){
    const ids=ok(await db.from("bookings").select("id").in("edition_id",campaignIds))!.map(b=>b.id);
    if(ids.length){ok(await db.from("manual_invoices").delete().in("booking_id",ids));ok(await db.from("bookings").delete().in("id",ids));}
    deleteLocalCampaignFixtures(campaignIds);ok(await db.from("zones").delete().in("id",zoneIds));
  }
  if(cartIds.length)ok(await db.from("reservation_carts").delete().in("id",cartIds));
  for(const id of userIds){ok(await db.from("admin_events").delete().eq("admin_user_id",id));expect((await db.auth.admin.deleteUser(id)).error).toBeNull();}
});
async function campaign(){
  const zone=randomUUID();zoneIds.push(zone);
  ok(await db.from("zones").insert({id:zone,name:`Directory area ${zone}`,slug:`directory-${zone}`,household_count:5000}));
  const id=ok(await admin.rpc("admin_create_square_campaign",{p:{zone_id:zone,name:"Directory fixture",issue_month:"2098-01-01",target_quantity:5000,reservation_deadline:"2097-12-15T23:59:00Z",artwork_due_at:"2097-12-20T23:59:00Z",mailing_window_start:"2098-01-11",mailing_window_end:"2098-01-15",layout_template:V2_TEMPLATE.key,unit_price_cents:44900,back_unit_price_cents:39900,double_price_cents:null}}))!;
  campaignIds.push(id);ok(await admin.rpc("admin_set_campaign_status",{p_id:id,p_action:"open"}));
  const slot=ok(await db.from("slots").select("id").eq("edition_id",id).eq("label","F1").single())!;
  return {id,slot:slot.id};
}
async function reservation(optIn:boolean,isTest=false,existingEmail?:string){
  const c=await campaign(),token=hash();
  const cart=ok(await db.rpc("hold_invoice_cart",{p_token_hash:token,p_pricing_mode:"launch",p_is_test:isTest,p_items:[{edition_id:c.id,mode:"standard",slot_ids:[c.slot],token_hash:hash()}]}))!;cartIds.push(cart);
  const b=ok(await db.from("bookings").select("id,price_cents").eq("cart_id",cart).single())!;
  const email=existingEmail??`directory-${randomUUID()}@example.com`;emails.push(email);
  const contact={businessName:"Directory fixture",contactName:"Private name",email,phone:"+19145550123",website:"https://example.com"};
  const save=(consent:boolean)=>db.rpc("save_invoice_cart_contact_with_directory",{p_hash:token,p_category_id:"plumbing",p_contact:contact,p_opt_in:consent});
  expect(ok(await save(optIn))).toBe("saved");
  ok(await db.from("booking_artwork").insert({booking_id:b.id,storage_path:`${b.id}/${randomUUID()}`,status:"ready",content_type:"image/png",width_px:1000,height_px:1000,byte_size:10000,crop_x:0,crop_y:0,crop_width:1000,crop_height:1000,zoom:1}));
  const confirm=()=>db.rpc("confirm_invoice_cart",{p_hash:token,p_terms_version:INVOICE_TERMS_VERSION,p_terms_text:invoiceReservationTerms([{name:"Directory fixture",amount:b.price_cents}]),p_references:{[b.id]:newReference()},p_amounts:{[b.id]:b.price_cents}});
  return {c,b,email,save,confirm};
}
const profiles=async(email:string)=>ok(await db.from("directory_profiles").select("*").eq("email",email))!;
const publicRows=async(id:string)=>ok(await anon.rpc("public_directory_entries"))!.filter(row=>row.id===id);
const edit=(id:string,enabled=true,consent=true)=>({p_id:id,p_business_name:"Directory fixture",p_description:"Local plumbing services",p_website:"https://example.com/?ref=inside914",p_category_id:"plumbing",p_enabled:enabled,p_consent:consent,p_note:"Local test change"});
const listing=(id:string,visibility="listed",consent=true)=>{
  const {p_enabled:ignored,...details}=edit(id,true,consent);void ignored;
  return {...details,p_visibility:visibility};
};
const history=async(id:string)=>({
  booking:ok(await db.from("bookings").select("*").eq("id",id).single()),
  contact:ok(await db.from("booking_contacts").select("*").eq("booking_id",id).single()),
  invoice:ok(await db.from("manual_invoices").select("*").eq("booking_id",id).single()),
  membership:ok(await db.from("directory_memberships").select("*").eq("booking_id",id).single()),
});
// Synthesize downstream mailing status only for our isolated UUID-scoped campaign.
// Print-proof generation is covered by its own integration tests; no production state is touched.
function mailed(id:string,status:"mailed"|"completed"="mailed"){
  if(!/^http:\/\/(127\.0\.0\.1|localhost):54321$/.test(process.env.SUPABASE_URL??"")||!campaignIds.includes(id))throw Error("Local fixture required");
  execFileSync("python3",["scripts/local-test-db.py","-c",`begin; alter table public.editions disable trigger square_mailing_readiness; update public.editions set status='${status}' where id='${id}'; set constraints all immediate; alter table public.editions enable trigger square_mailing_readiness; commit;`],{stdio:"pipe"});
}

test("admins can add an opted-in company without creating a reservation or invoice; duplicates preserve the company",async()=>{
  const email=`directory-${randomUUID()}@example.com`;emails.push(email);
  const input={p_business_name:"Manual company",p_description:"Asbestos testing and surveys",p_website:"https://example.com",p_category_id:"asbestos-testing",p_contact_name:"Private contact",p_email:email,p_phone:"+19145550123",p_consent:true,p_note:"Owner requested manual listing"};
  const untouched=async()=>({
    bookings:ok(await db.from("bookings").select("*").order("id")),
    contacts:ok(await db.from("booking_contacts").select("*").order("booking_id")),
    invoices:ok(await db.from("manual_invoices").select("*").order("booking_id")),
  });
  const before=await untouched();
  const id=ok(await admin.rpc("admin_add_directory_company",input))!;
  expect(await untouched()).toEqual(before);
  const original=(await profiles(email))[0];
  expect(original).toMatchObject({id,listing_enabled:true,listing_override:true});
  expect(original.opted_in_at).toBeTruthy();
  expect(await publicRows(id)).toMatchObject([{business_name:"Manual company",category_name:"Asbestos testing",areas:[]}]);
  expect(JSON.stringify(await publicRows(id))).not.toContain(email);
  expect(ok(await db.from("directory_memberships").select("*").eq("profile_id",id))).toEqual([]);
  expect((await admin.rpc("admin_add_directory_company",{...input,p_business_name:"  MANUAL COMPANY  ",p_email:email.toUpperCase(),p_contact_name:"Should never overwrite"})).error?.message).toContain("directory_company_exists");
  expect((await profiles(email))[0]).toEqual(original);
  expect(ok(await db.from("admin_events").select("id").eq("target_id",id).eq("event_type","directory.created"))).toHaveLength(1);
  const {p_id:ignored,...update}=listing(id);void ignored;
  ok(await admin.rpc("admin_save_directory_listing",{...update,p_id:id,p_visibility:"hidden"}));expect(await publicRows(id)).toEqual([]);
  ok(await admin.rpc("admin_save_directory_listing",{...update,p_id:id,p_visibility:"listed"}));expect(await publicRows(id)).toHaveLength(1);
  expect(await untouched()).toEqual(before);
  // A later genuine booking joins the same identity, without losing manual visibility.
  ok(await admin.rpc("admin_save_directory_listing",{...listing(id),p_business_name:"Corrected public name"}));
  const r=await reservation(true,false,email);
  ok(await db.from("booking_contacts").update({business_name:"Manual company"}).eq("booking_id",r.b.id));
  ok(await r.confirm());
  expect(await profiles(email)).toHaveLength(1);
  expect((await profiles(email))[0]).toMatchObject({id,business_name:"Corrected public name",listing_override:true});
  expect(ok(await db.from("directory_memberships").select("*").eq("profile_id",id))).toHaveLength(1);
});
test("company creation rejects unprivileged callers, absent consent and unsafe input without partial records",async()=>{
  const email=`directory-${randomUUID()}@example.com`;emails.push(email);
  const input={p_business_name:"Rejected company",p_description:"",p_website:"https://example.com",p_category_id:"asbestos-testing",p_contact_name:"",p_email:email,p_phone:"",p_consent:true,p_note:"Local test"};
  for(const session of [anon,ordinary])expect((await session.rpc("admin_add_directory_company",input)).error).not.toBeNull();
  for(const invalid of [{...input,p_consent:false},{...input,p_note:""},{...input,p_website:"javascript:alert(1)"},{...input,p_email:"invalid-email"}])expect((await admin.rpc("admin_add_directory_company",invalid)).error).not.toBeNull();
  expect(await profiles(email)).toEqual([]);
});

test("opt-in is separate and reversible before confirming; no-card confirmation registers once",async()=>{
  const r=await reservation(true);
  expect(await profiles(r.email)).toEqual([]);
  expect(ok(await db.from("booking_contacts").select("directory_opt_in_at").eq("booking_id",r.b.id).single())?.directory_opt_in_at).toBeTruthy();
  expect(ok(await r.save(false))).toBe("saved");
  expect(ok(await db.from("booking_contacts").select("directory_opt_in_at").eq("booking_id",r.b.id).single())?.directory_opt_in_at).toBeNull();
  expect(ok(await r.confirm())).toBe("confirmed");expect(ok(await r.confirm())).toBe("already_confirmed");
  const p=await profiles(r.email);expect(p).toHaveLength(1);expect(p[0].opted_in_at).toBeNull();
  expect(ok(await db.from("directory_memberships").select("*").eq("profile_id",p[0].id))).toHaveLength(1);
  expect(await publicRows(p[0].id)).toEqual([]);
  expect(ok(await db.from("bookings").select("stripe_payment_method_id,payment_flow").eq("id",r.b.id).single())).toMatchObject({stripe_payment_method_id:null,payment_flow:"manual_invoice"});
});
test("requires paid AND mailed AND consent; public projection cannot expose contacts",async()=>{
  const r=await reservation(true);expect(ok(await r.confirm())).toBe("confirmed");const p=(await profiles(r.email))[0];
  expect(await publicRows(p.id)).toEqual([]);
  ok(await db.from("manual_invoices").update({status:"paid",paid_at:new Date().toISOString()}).eq("booking_id",r.b.id));
  expect(await publicRows(p.id)).toEqual([]);
  mailed(r.c.id);
  const rows=await publicRows(p.id);expect(rows).toHaveLength(1);
  expect(Object.keys(rows[0]).sort()).toEqual(["areas","business_name","category_id","category_name","description","id","website"]);
  expect(JSON.stringify(rows)).not.toContain(r.email);expect(JSON.stringify(rows)).not.toContain("Private name");
  expect(ok(await admin.rpc("admin_save_directory_profile",edit(p.id,false)))).toBe("saved");expect(await publicRows(p.id)).toEqual([]);
  expect(ok(await admin.rpc("admin_save_directory_profile",edit(p.id,true,false)))).toBe("saved");expect(await publicRows(p.id)).toEqual([]);
  expect(ok(await admin.rpc("admin_save_directory_profile",edit(p.id)))).toBe("saved");expect(await publicRows(p.id)).toHaveLength(1);
  mailed(r.c.id,"completed");expect(await publicRows(p.id)).toHaveLength(1);
  ok(await db.from("manual_invoices").update({status:"refunded"}).eq("booking_id",r.b.id));expect(await publicRows(p.id)).toEqual([]);
  ok(await db.from("bookings").update({status:"cancelled"}).eq("id",r.b.id));
  const companies=z.array(DirectoryCompany).parse(ok(await admin.rpc("admin_directory_companies")));
  expect(companies.find(c=>c.id===p.id)).toMatchObject({email:r.email,qualified_count:0,reservations:[{booking_status:"cancelled",invoice_status:"refunded"}]});
  expect(ok(await db.from("admin_events").select("id").eq("target_id",p.id).eq("event_type","directory.updated"))).toHaveLength(3);
});
test("an unpaid mailed fixture and a paid unconsented fixture remain private",async()=>{
  const a=await reservation(true);ok(await a.confirm());const pa=(await profiles(a.email))[0];mailed(a.c.id);expect(await publicRows(pa.id)).toEqual([]);
  const b=await reservation(false);ok(await b.confirm());const pb=(await profiles(b.email))[0];mailed(b.c.id);ok(await db.from("manual_invoices").update({status:"paid"}).eq("booking_id",b.b.id));expect(await publicRows(pb.id)).toEqual([]);
});
test("admins can list, hide and restore an unpaid unmailed company without changing its history or payment",async()=>{
  const r=await reservation(true);ok(await r.confirm());const p=(await profiles(r.email))[0];
  const before=await history(r.b.id);
  expect(p.listing_override).toBe(false);expect(await publicRows(p.id)).toEqual([]);
  for(const mode of ["listed","hidden","listed","automatic"]){
    expect(ok(await admin.rpc("admin_save_directory_listing",listing(p.id,mode)))).toBe("saved");
    const rows=await publicRows(p.id);expect(rows).toHaveLength(mode==="listed"?1:0);
    if(mode==="listed"){
      expect(rows[0].areas).toEqual([]); // Never claim that an unmailed campaign was advertised in.
      expect(Object.keys(rows[0]).sort()).toEqual(["areas","business_name","category_id","category_name","description","id","website"]);
    }
    expect(await history(r.b.id)).toEqual(before);
  }
  const company=z.array(DirectoryCompany).parse(ok(await admin.rpc("admin_directory_companies"))).find(c=>c.id===p.id);
  expect(company).toMatchObject({qualified_count:0,email:r.email,listing_override:false,reservations:[{booking_status:"reserved",campaign_status:"open",invoice_status:"unbilled"}]});
  const events=ok(await db.from("admin_events").select("details").eq("target_id",p.id).eq("event_type","directory.updated"))!;
  expect(events).toHaveLength(4);
  expect(events.map(e=>e.details)).toContainEqual(expect.objectContaining({previous_visibility:"listed",visibility:"hidden",note:"Local test change"}));
});
test("manual listings survive unfulfilled campaigns, but consent revocation always hides them",async()=>{
  const r=await reservation(true);ok(await r.confirm());const p=(await profiles(r.email))[0];
  ok(await admin.rpc("admin_save_directory_listing",listing(p.id)));
  ok(await db.from("bookings").update({status:"cancelled"}).eq("id",r.b.id));
  ok(await db.from("manual_invoices").update({status:"void"}).eq("booking_id",r.b.id));
  ok(await admin.rpc("admin_set_campaign_status",{p_id:r.c.id,p_action:"cancel"}));
  expect(await publicRows(p.id)).toHaveLength(1);
  const before=await history(r.b.id);
  ok(await admin.rpc("admin_save_directory_listing",listing(p.id,"hidden")));expect(await publicRows(p.id)).toEqual([]);
  ok(await admin.rpc("admin_save_directory_listing",listing(p.id)));expect(await publicRows(p.id)).toHaveLength(1);
  // Even older clients revoking consent cannot leave a manual listing public.
  ok(await admin.rpc("admin_save_directory_profile",edit(p.id,true,false)));expect(await publicRows(p.id)).toEqual([]);
  expect((await admin.rpc("admin_save_directory_listing",listing(p.id,"listed",false))).error?.message).toContain("directory_consent_required");
  expect(await history(r.b.id)).toEqual(before);
});
test("manual publishing enforces admin authorization, validation and consent transactionally",async()=>{
  const r=await reservation(false);ok(await r.confirm());const p=(await profiles(r.email))[0];
  const before=await profiles(r.email);
  for(const session of [anon,ordinary])expect((await session.rpc("admin_save_directory_listing",listing(p.id))).error).not.toBeNull();
  for(const invalid of [listing(p.id,"listed",false),listing(p.id,"unsupported"),{...listing(p.id),p_website:"javascript:alert(1)"},{...listing(p.id),p_note:""}]){
    expect((await admin.rpc("admin_save_directory_listing",invalid)).error).not.toBeNull();
  }
  expect(await profiles(r.email)).toEqual(before);expect(await publicRows(p.id)).toEqual([]);
  expect(ok(await db.from("admin_events").select("id").eq("target_id",p.id).eq("event_type","directory.updated"))).toEqual([]);
  expect((await admin.from("directory_profiles").update({listing_override:true}).eq("id",p.id)).error).not.toBeNull();
});
test("repeat advertisers share one profile, keep admin edits and stay listed through another qualified campaign",async()=>{
  const a=await reservation(true);ok(await a.confirm());const p=(await profiles(a.email))[0];
  ok(await admin.rpc("admin_save_directory_profile",{...edit(p.id),p_business_name:"Admin corrected name"}));
  const b=await reservation(true,false,a.email);ok(await b.confirm());
  expect(await profiles(a.email)).toHaveLength(1);expect((await profiles(a.email))[0].business_name).toBe("Admin corrected name");
  for(const r of [a,b]){ok(await db.from("manual_invoices").update({status:"paid"}).eq("booking_id",r.b.id));mailed(r.c.id);}
  expect((await publicRows(p.id))[0].areas).toHaveLength(2);
  ok(await db.from("manual_invoices").update({status:"refunded"}).eq("booking_id",a.b.id));expect((await publicRows(p.id))[0].areas).toHaveLength(1);
});
test("test reservations are excluded; anonymous and ordinary users cannot read or change private companies",async()=>{
  const r=await reservation(true,true);ok(await r.confirm());expect(await profiles(r.email)).toEqual([]);
  const real=await reservation(true);ok(await real.confirm());const p=(await profiles(real.email))[0];
  expect((await anon.from("directory_profiles").select("*")).error).not.toBeNull();
  expect(ok(await ordinary.from("directory_profiles").select("*").eq("id",p.id))).toEqual([]);
  for(const session of [anon,ordinary]){
    expect((await session.rpc("admin_directory_companies")).error).not.toBeNull();
    expect((await session.rpc("admin_save_directory_profile",edit(p.id))).error).not.toBeNull();
    expect((await session.rpc("save_invoice_cart_contact_with_directory",{p_hash:hash(),p_category_id:"plumbing",p_contact:{},p_opt_in:true})).error).not.toBeNull();
  }
  expect((await admin.from("directory_profiles").update({listing_enabled:false}).eq("id",p.id)).error).not.toBeNull();
  for(const url of ["javascript:alert(1)","https://user:pass@example.com"]){expect((await admin.rpc("admin_save_directory_profile",{...edit(p.id),p_website:url})).error).not.toBeNull();}
});
