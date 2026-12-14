import {randomBytes,randomUUID} from "node:crypto";
import {createClient} from "@supabase/supabase-js";
import {expect,test} from "@playwright/test";
import type {Database} from "../src/lib/supabase/database.types";
import {deleteLocalCampaignFixtures} from "../tests/integration/local-layout-fixture";
process.loadEnvFile(".env.local");
const url=process.env.NEXT_PUBLIC_SUPABASE_URL!;
if(!/^http:\/\/(127\.0\.0\.1|localhost):54321$/.test(url))throw Error("Local fixtures only");
const db=createClient<Database>(url,process.env.SUPABASE_SECRET_KEY!,{auth:{persistSession:false}});
const admin=createClient<Database>(url,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{auth:{persistSession:false}});
const email=`manual-invoice-${randomUUID()}@example.com`,password=randomBytes(24).toString("hex");
const ok=<T>(r:{data:T;error:unknown})=>{expect(r.error).toBeNull();return r.data;};
const carts:string[]=[],bookings:string[]=[];let user:string,campaign:string,zone:string;
test.beforeAll(async()=>{
 const created=await db.auth.admin.createUser({email,password,email_confirm:true});expect(created.error).toBeNull();user=created.data.user!.id;
 ok(await db.from("admins").insert({user_id:user}));expect((await admin.auth.signInWithPassword({email,password})).error).toBeNull();
 zone=randomUUID();ok(await db.from("zones").insert({id:zone,name:`Invoice admin fixture ${zone}`,slug:`invoice-admin-${zone}`,household_count:5000}));
 campaign=ok(await admin.rpc("admin_create_square_campaign",{p:{zone_id:zone,name:"Invoice admin fixture",issue_month:"2098-07-01",target_quantity:5000,reservation_deadline:"2098-06-15T23:59:00Z",artwork_due_at:"2098-06-20T23:59:00Z",mailing_window_start:"2098-07-11",mailing_window_end:"2098-07-15",layout_template:"amazingmail-9x6-v2",unit_price_cents:44900,back_unit_price_cents:39900,double_price_cents:null}}))!;
 ok(await admin.rpc("admin_set_campaign_status",{p_id:campaign,p_action:"open"}));
 const slots=ok(await db.from("slots").select("id").eq("edition_id",campaign))!,categories=ok(await db.from("advertising_categories").select("id").order("id").limit(10))!;
 for(const [i,slot] of slots.entries()){
  const hash=randomBytes(32).toString("hex");
  const cart=ok(await db.rpc("hold_invoice_cart",{p_token_hash:hash,p_pricing_mode:"launch",p_is_test:true,p_items:[{edition_id:campaign,mode:"standard",slot_ids:[slot.id],token_hash:randomBytes(32).toString("hex")}]}))!;carts.push(cart);
  const b=ok(await db.from("bookings").select("id,price_cents").eq("cart_id",cart).single())!;bookings.push(b.id);
  expect(ok(await db.rpc("save_invoice_cart_contact",{p_hash:hash,p_category_id:categories[i].id,p_contact:{businessName:`Business ${i}`,contactName:"Fixture",email:"fixture@example.com",phone:"+19145550123"}}))).toBe("saved");
  ok(await db.from("booking_artwork").insert({booking_id:b.id,storage_path:`${b.id}/synthetic`,status:"ready",content_type:"image/png",width_px:1000,height_px:1000,byte_size:10000,crop_x:0,crop_y:0,crop_width:1000,crop_height:1000,zoom:1}));
  expect(ok(await db.rpc("confirm_invoice_cart",{p_hash:hash,p_terms_version:"2026-12-07-invoice-1",p_terms_text:"Local fixture: reserve without a card and receive a separate invoice after all ten businesses reserve.",p_references:{[b.id]:`IN914-ABC${String(i).replace(/0/g,"A").replace(/1/g,"B")}23`},p_amounts:{[b.id]:b.price_cents}}))).toBe("confirmed");
 }
});
test.afterAll(async()=>{
 if(bookings.length){ok(await db.from("manual_invoices").delete().in("booking_id",bookings));ok(await db.from("bookings").delete().in("id",bookings));}
 if(carts.length)ok(await db.from("reservation_carts").delete().in("id",carts));
 if(campaign)deleteLocalCampaignFixtures([campaign]);if(zone)ok(await db.from("zones").delete().eq("id",zone));
 if(user){ok(await db.from("admin_events").delete().eq("admin_user_id",user));await admin.auth.signOut();expect((await db.auth.admin.deleteUser(user)).error).toBeNull();}
});
test("owner sees full-card notification and records an external invoice as sent and paid",async({page})=>{
 await page.goto("/admin/login");await page.getByLabel("Email").fill(email);await page.getByLabel("Password").fill(password);await page.getByRole("button",{name:"Sign in",exact:true}).click();await expect(page).toHaveURL(/\/admin$/);
 await expect(page.getByRole("link",{name:"Invoice admin fixture: Postcard full: send invoices and track payments",exact:true})).toBeVisible();
 await page.goto(`/admin/advertisers/${bookings[0]}`);
 await page.getByLabel("Stripe invoice or payment link").fill("https://invoice.stripe.com/i/local-fixture");
 await page.getByLabel("Invoice reference").fill("LOCAL-INV-001");
 await page.getByLabel("Invoice status").selectOption("sent");await page.getByLabel("Record a note").fill("Sent separately in Stripe");
 await page.getByRole("button",{name:"Save invoice record"}).click();
 await expect(page.getByText("Invoice record updated. This records your entry; no payment or email was sent.")).toBeVisible();
 await page.reload();await expect(page.getByLabel("Invoice status")).toHaveValue("sent");
 await expect(page.getByLabel("Invoice reference")).toHaveValue("LOCAL-INV-001");
 await page.getByLabel("Invoice status").selectOption("paid");await page.getByLabel("Record a note").fill("Payment verified in Stripe");await page.getByRole("button",{name:"Save invoice record"}).click();
 await expect.poll(async()=>ok(await db.from("manual_invoices").select("status").eq("booking_id",bookings[0]).single())?.status).toBe("paid");
 await page.reload();await expect(page.getByLabel("Invoice status")).toHaveValue("paid");
 await page.goto(`/admin/payments?campaign=${campaign}`);await expect(page.getByText("Marked paid",{exact:true}).filter({visible:true})).toBeVisible();
 expect(ok(await db.from("zone_charges").select("id").eq("edition_id",campaign))).toEqual([]);
 for(const width of [375,1440]){await page.setViewportSize({width,height:1000});expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);await page.screenshot({path:`/private/tmp/inside914-invoices-${width}.png`,fullPage:true});}
});
