import { afterAll,beforeAll,expect,test,vi } from "vitest";
vi.mock("server-only",()=>({}));
import { randomBytes,randomUUID } from "node:crypto";
import sharp from "sharp";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { V2_TEMPLATE } from "@/lib/admin/layouts";
import { deleteLocalCampaignFixtures } from "./local-layout-fixture";
import { newReference } from "@/lib/checkout/service";
import { INVOICE_TERMS_VERSION,invoiceReservationTerms } from "@/lib/checkout/invoice-terms";
import { processOutboxForBooking } from "@/lib/email/outbox";
import { dispatchOwnerNotifications } from "@/lib/operations/notifications";
import { resolveAccessToken } from "@/lib/access/tokens";
import type { SendEmail } from "@/lib/email/provider";

const db=createClient<Database>(process.env.SUPABASE_URL!,process.env.SUPABASE_SECRET_KEY!,{auth:{persistSession:false}});
const admin=createClient<Database>(process.env.SUPABASE_URL!,process.env.SUPABASE_ANON_KEY!,{auth:{persistSession:false}});
const anon=createClient<Database>(process.env.SUPABASE_URL!,process.env.SUPABASE_ANON_KEY!,{auth:{persistSession:false}});
const ok=<T>(r:{data:T;error:unknown})=>{expect(r.error).toBeNull();return r.data;};
const hash=()=>randomBytes(32).toString("hex");
const campaigns:string[]=[],zones:string[]=[],carts:string[]=[];
const deliveryIds:string[]=[],alertIds:string[]=[];
const artworkPaths:string[]=[];
let user:string;
beforeAll(async()=>{
 const email=`invoice-${randomUUID()}@example.com`,password=hash();
 const created=await db.auth.admin.createUser({email,password,email_confirm:true});user=created.data.user!.id;
 ok(await db.from("admins").insert({user_id:user}));expect((await admin.auth.signInWithPassword({email,password})).error).toBeNull();
});
afterAll(async()=>{
 if(artworkPaths.length)ok(await db.storage.from("artwork").remove(artworkPaths));
 if(alertIds.length)ok(await db.from("operational_alerts").delete().in("id",alertIds));
 if(deliveryIds.length)ok(await db.from("email_deliveries").delete().in("id",deliveryIds));
 if(campaigns.length){const ids=ok(await db.from("bookings").select("id").in("edition_id",campaigns))!.map(b=>b.id);
  if(ids.length){ok(await db.from("manual_invoices").delete().in("booking_id",ids));ok(await db.from("bookings").delete().in("id",ids));}
  deleteLocalCampaignFixtures(campaigns);ok(await db.from("zones").delete().in("id",zones));
 }
 if(carts.length)ok(await db.from("reservation_carts").delete().in("id",carts));
 if(user){ok(await db.from("admin_events").delete().eq("admin_user_id",user));await admin.auth.signOut();expect((await db.auth.admin.deleteUser(user)).error).toBeNull();}
});
async function campaign(){
 const zone=randomUUID();zones.push(zone);ok(await db.from("zones").insert({id:zone,name:`Invoice fixture ${zone}`,slug:`invoice-${zone}`,household_count:5000}));
 const id=ok(await admin.rpc("admin_create_square_campaign",{p:{zone_id:zone,name:"Invoice fixture",issue_month:"2098-01-01",target_quantity:5000,reservation_deadline:"2097-12-15T23:59:00Z",artwork_due_at:"2097-12-20T23:59:00Z",mailing_window_start:"2098-01-11",mailing_window_end:"2098-01-15",layout_template:V2_TEMPLATE.key,unit_price_cents:44900,back_unit_price_cents:39900,double_price_cents:null}}))!;
 campaigns.push(id);ok(await admin.rpc("admin_set_campaign_status",{p_id:id,p_action:"open"}));
 const slots=ok(await db.from("slots").select("id,label,side").eq("edition_id",id).order("label"))!;
 return {id,slots};
}
type Campaign=Awaited<ReturnType<typeof campaign>>;
async function hold(cs:Campaign[],label="F1",isTest=true){
 const token=hash();const result=await db.rpc("hold_invoice_cart",{p_token_hash:token,p_pricing_mode:"launch",p_is_test:isTest,p_items:cs.map(c=>({edition_id:c.id,mode:"standard",slot_ids:[c.slots.find(s=>s.label===label)!.id],token_hash:hash()}))});
 const id=ok(result)!;carts.push(id);
 const members=ok(await db.from("bookings").select("*").eq("cart_id",id))!;
 return {id,token,members};
}
type Held=Awaited<ReturnType<typeof hold>>;
const contact={businessName:"Local business",contactName:"Fixture",email:"fixture@example.com",phone:"+19145550123",website:null};
const save=(h:Held,category="plumbing")=>db.rpc("save_invoice_cart_contact",{p_hash:h.token,p_category_id:category,p_contact:contact});
async function art(h:Held,upload=false){for(const b of h.members){
 const path=`${b.id}/${randomUUID()}`;
 const image=upload?await sharp({create:{width:1000,height:1000,channels:3,background:"white"}}).png().toBuffer():null;
 if(image){ok(await db.storage.from("artwork").upload(path,image,{contentType:"image/png"}));artworkPaths.push(path);}
 ok(await db.from("booking_artwork").insert({booking_id:b.id,storage_path:path,status:"ready",content_type:"image/png",width_px:1000,height_px:1000,byte_size:image?.length??10000,crop_x:0,crop_y:0,crop_width:1000,crop_height:1000,zoom:1}));
}}
function confirmation(h:Held){return {p_hash:h.token,p_terms_version:INVOICE_TERMS_VERSION,p_terms_text:invoiceReservationTerms(h.members.map(b=>({name:"Invoice fixture",amount:b.price_cents}))),p_references:Object.fromEntries(h.members.map(b=>[b.id,newReference()])),p_amounts:Object.fromEntries(h.members.map(b=>[b.id,b.price_cents]))};}

test("card-free holds use front/back prices and prevent direct client mutations",async()=>{
 const c=await campaign(),front=await hold([c]),back=await hold([c],"B1");
 expect(front.members[0]).toMatchObject({price_cents:44900,payment_flow:"manual_invoice",stripe_customer_id:null,stripe_setup_intent_id:null,stripe_payment_method_id:null});
 expect(back.members[0].price_cents).toBe(39900);
 expect((await anon.rpc("hold_invoice_cart",{p_token_hash:hash(),p_items:[],p_pricing_mode:"launch"})).error).not.toBeNull();
 expect((await anon.rpc("save_invoice_cart_contact",{p_hash:front.token,p_category_id:"plumbing",p_contact:contact})).error).not.toBeNull();
 expect((await anon.rpc("confirm_invoice_cart",confirmation(front))).error).not.toBeNull();
 expect((await anon.from("manual_invoices").select("*")).error).not.toBeNull();
});
test("same-category contact races have one winner; changing and releasing claims works",async()=>{
 const c=await campaign(),a=await hold([c],"F1"),b=await hold([c],"F2");
 const results=await Promise.all([save(a),save(b)]);expect(results.map(ok).sort()).toEqual(["category_unavailable","saved"]);
 const winner=results[0].data==="saved"?a:b,loser=winner===a?b:a;
 expect(ok(await save(winner,"hvac"))).toBe("saved");expect(ok(await save(loser))).toBe("saved");
 ok(await db.from("bookings").update({status:"released"}).eq("cart_id",winner.id));
 expect(ok(await save(loser,"hvac"))).toBe("saved");
});
test("multi-area category conflicts leave every member unchanged",async()=>{
 const a=await campaign(),b=await campaign(),existing=await hold([a]);expect(ok(await save(existing))).toBe("saved");
 const group=await hold([a,b],"F2");expect(ok(await save(group))).toBe("category_unavailable");
 expect(ok(await db.from("bookings").select("category_id").eq("cart_id",group.id))!.every(x=>x.category_id===null)).toBe(true);
 expect(ok(await save(group,"hvac"))).toBe("saved");
});
test("confirmation requires category, contact, saved artwork and unchanged prices; retries queue once",async()=>{
 const c=await campaign(),h=await hold([c]);
 expect(ok(await db.rpc("confirm_invoice_cart",confirmation(h)))).toBe("category_required");
 expect(ok(await save(h))).toBe("saved");
 expect(ok(await db.rpc("confirm_invoice_cart",confirmation(h)))).toBe("artwork_missing");
 await art(h);
 expect(ok(await db.rpc("confirm_invoice_cart",{...confirmation(h),p_amounts:{[h.members[0].id]:1}}))).toBe("terms_changed");
 expect(ok(await db.rpc("confirm_invoice_cart",confirmation(h)))).toBe("confirmed");
 expect(ok(await db.rpc("confirm_invoice_cart",confirmation(h)))).toBe("already_confirmed");
 expect(ok(await db.from("email_outbox").select("id").eq("booking_id",h.members[0].id).eq("kind","reservation_confirmed"))).toHaveLength(1);
 expect(ok(await db.from("reservation_acceptances").select("amount_cents").eq("booking_id",h.members[0].id))).toEqual([{amount_cents:44900}]);
 expect(ok(await db.from("payment_consents").select("id").eq("booking_id",h.members[0].id))).toEqual([]);
 expect((await db.from("bookings").update({stripe_payment_method_id:"pm_forbidden"}).eq("id",h.members[0].id)).error).not.toBeNull();
 const other=await hold([c],"F2");expect(ok(await save(other))).toBe("category_unavailable");
});
test("ten confirmed businesses create one full-card alert and admin-only manual payment tracking",async()=>{
 const c=await campaign(),categories=["plumbing","hvac","dental","roofing","electrician","cleaning","landscaping","pet-care","pizza","bakery"],held:Held[]=[];
 for(let i=0;i<10;i++){const h=await hold([c],c.slots[i].label);held.push(h);expect(ok(await save(h,categories[i]))).toBe("saved");await art(h);
  // Even the tenth held space must not trigger invoicing before confirmation.
  ok(await db.rpc("refresh_operational_alerts"));
  expect(ok(await db.from("operational_alerts").select("id").eq("logical_key",`full:${c.id}`))).toEqual([]);
  expect(ok(await db.rpc("confirm_invoice_cart",confirmation(h)))).toBe("confirmed");
  if(i===0)expect((await admin.rpc("admin_record_manual_invoice",{p_booking_id:h.members[0].id,p_status:"sent",p_url:"https://invoice.stripe.com/i/fixture",p_reference:"fixture",p_note:"Fixture invoice sent"})).error?.message).toBe("campaign_not_full");
 }
 const alert=ok(await db.from("operational_alerts").select("id,title,href").eq("logical_key",`full:${c.id}`).single())!;
 alertIds.push(alert.id);
 expect(alert).toMatchObject({title:"Postcard full: 10 businesses reserved. Send invoices and track payments.",href:`/admin/payments?campaign=${c.id}`});
 vi.stubEnv("ADMIN_NOTIFICATION_EMAIL","owner-fixture@example.com");
 vi.stubEnv("INSIDE914_DEV_TEST_RESERVATIONS","false");
 try {
  const send=vi.fn<SendEmail>(async()=>({id:randomUUID()}));
  await Promise.all([dispatchOwnerNotifications(db,send,[alert.id]),dispatchOwnerNotifications(db,send,[alert.id])]);
  const delivery=ok(await db.from("email_deliveries").select("id,status,provider_message_id").eq("logical_key",`owner-alert:${alert.id}`).single())!;
  deliveryIds.push(delivery.id);
  expect(delivery.status).toBe("accepted");expect(send).toHaveBeenCalledTimes(1);
  expect(send.mock.calls[0][0]).toMatchObject({to:"owner-fixture@example.com",subject:`Inside914: ${alert.title}`});
  expect(send.mock.calls[0][0].text).toContain(`/admin/payments?campaign=${c.id}`);
  expect(ok(await db.rpc("confirm_invoice_cart",confirmation(held[9])))).toBe("already_confirmed");
  await dispatchOwnerNotifications(db,send,[alert.id]);expect(send).toHaveBeenCalledTimes(1);
  ok(await db.rpc("record_email_event",{p_event_id:randomUUID(),p_delivery_id:delivery.id,p_provider_id:delivery.provider_message_id!,p_kind:"email.delivered",p_at:new Date().toISOString()}));
  expect(ok(await admin.from("email_deliveries").select("provider_outcome").eq("id",delivery.id).single())?.provider_outcome).toBe("email.delivered");
 } finally {vi.unstubAllEnvs();}
 const id=held[0].members[0].id,args={p_booking_id:id,p_status:"sent",p_url:"https://invoice.stripe.com/i/fixture",p_reference:"fixture",p_note:"Recorded by local test"};
 expect((await anon.rpc("admin_record_manual_invoice",args)).error).not.toBeNull();
 expect((await admin.rpc("admin_record_manual_invoice",{...args,p_status:"paid"})).error?.message).toBe("mark_invoice_sent_first");
 expect(ok(await admin.rpc("admin_record_manual_invoice",args))).toBe("done");
 expect((await db.from("bookings").update({status:"cancelled"}).eq("id",id)).error?.message).toBe("void_or_refund_invoice_before_cancellation");
 // An already-sent invoice can be recorded as paid even after another business cancels.
 ok(await db.from("bookings").update({status:"cancelled"}).eq("id",held[1].members[0].id));
 expect(ok(await admin.rpc("admin_record_manual_invoice",{...args,p_status:"paid"}))).toBe("done");
 expect((await db.from("bookings").update({status:"cancelled"}).eq("id",id)).error?.message).toBe("void_or_refund_invoice_before_cancellation");
 expect(ok(await admin.rpc("admin_record_manual_invoice",{...args,p_status:"refunded"}))).toBe("done");
 expect(ok(await db.from("zone_charges").select("id").eq("edition_id",c.id))).toEqual([]);
 expect(ok(await db.from("admin_events").select("id").eq("target_id",id).eq("event_type","invoice.manually_recorded"))).toHaveLength(3);
});

test.each(["F1","B1"])("%s invoice confirmation prepares a valid private link and sends once",async(label)=>{
 // Local database only; an injected provider records messages without external email.
 const c=await campaign(),h=await hold([c],label,false);expect(ok(await save(h))).toBe("saved");await art(h,true);
 expect(ok(await db.rpc("confirm_invoice_cart",confirmation(h)))).toBe("confirmed");
 const send=vi.fn<SendEmail>(async()=>({id:randomUUID()}));
 expect(await processOutboxForBooking(db,h.members[0].id,send)).toEqual(["sent"]);
 const outbox=ok(await db.from("email_outbox").select("id,status").eq("booking_id",h.members[0].id).single())!;
 const delivery=ok(await db.from("email_deliveries").select("id,status,provider_message_id").eq("outbox_id",outbox.id).single())!;
 deliveryIds.push(delivery.id);
 expect(send).toHaveBeenCalledTimes(1);expect(outbox.status).toBe("sent");
 const message=send.mock.calls[0][0];expect(message.to).toBe(contact.email);
 expect(message.text).toContain(label==="F1"?"$449":"$399");
 expect(message.text).toContain("No card has been saved and there will be no automatic charge");
 expect(message.text).toContain("10 businesses");
 const access=message.text.match(/\/reservation\/access#([A-Za-z0-9_-]+)/)?.[1];expect(access).toBeTruthy();
 expect(await resolveAccessToken(db,access!)).toBe(h.members[0].id);
 await processOutboxForBooking(db,h.members[0].id,send);expect(send).toHaveBeenCalledTimes(1);
 ok(await db.rpc("record_email_event",{p_event_id:randomUUID(),p_delivery_id:delivery.id,p_provider_id:delivery.provider_message_id!,p_kind:"email.delivered",p_at:new Date().toISOString()}));
 expect(ok(await admin.from("email_deliveries").select("provider_outcome").eq("id",delivery.id).single())?.provider_outcome).toBe("email.delivered");
});

test("expired holds, unknown categories and bypassed confirmation cannot claim a business",async()=>{
 const c=await campaign(),a=await hold([c]);
 expect(ok(await save(a,"unknown-category"))).toBe("invalid_category");
 expect((await db.from("bookings").update({status:"reserved",reference:newReference(),confirmed_at:new Date().toISOString(),hold_expires_at:null}).eq("id",a.members[0].id)).error).not.toBeNull();
 expect(ok(await save(a))).toBe("saved");
 ok(await db.from("bookings").update({hold_expires_at:new Date(Date.now()-1000).toISOString()}).eq("id",a.members[0].id));
 expect(ok(await db.rpc("confirm_invoice_cart",confirmation(a)))).toBe("hold_expired");
 const b=await hold([c],"F2");expect(ok(await save(b))).toBe("saved");
 expect((await admin.from("manual_invoices").insert({booking_id:b.members[0].id,status:"paid"})).error).not.toBeNull();
});
test("campaign repricing keeps the customer's accepted hold amount",async()=>{
 const c=await campaign(),h=await hold([c]);expect(ok(await save(h))).toBe("saved");await art(h);
 ok(await admin.rpc("admin_update_campaign",{p_id:c.id,p:{unit_price_cents:49900,back_unit_price_cents:42900}}));
 expect(ok(await db.rpc("confirm_invoice_cart",confirmation(h)))).toBe("confirmed");
 expect(ok(await db.from("bookings").select("price_cents").eq("id",h.members[0].id).single())?.price_cents).toBe(44900);
});
