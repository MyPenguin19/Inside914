import "server-only";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";
import { ownedCart, cartGate } from "./cart";
import { hashHoldToken } from "./hold-token";
import { newReference } from "@/lib/checkout/service";
import { getReservationView } from "@/lib/checkout/reservation";
import { invoiceReservationTerms, INVOICE_TERMS_VERSION } from "@/lib/checkout/invoice-terms";
import { processOutboxForBooking } from "@/lib/email/outbox";
import { assertCheckoutReleased } from "@/lib/checkout/release";

export const InvoiceAcceptance = z.object({accepted:z.literal(true),termsVersion:z.literal(INVOICE_TERMS_VERSION),displayedTerms:z.string().min(50).max(10000)});
export async function confirmInvoiceCart(db: SupabaseClient<Database>, token: string | undefined, input: unknown) {
  assertCheckoutReleased();
  const acceptance = InvoiceAcceptance.safeParse(input);
  if (!acceptance.success) return "consent_required";
  const cart = await ownedCart(db,token);
  if (!cart || !token) return "no_hold";
  if (cart.members.some(b=>b.paymentFlow!=="manual_invoice")) return "not_pending";
  if (cart.members.every(b=>b.status==="reserved")) return "already_confirmed";
  const gate=cartGate(cart.members,true);
  if(gate)return gate;
  if(cart.members.some(b=>!b.categoryId))return "category_required";
  const views=await Promise.all(cart.members.map(b=>getReservationView(db,b.id)));
  if(views.some(v=>!v?.campaignName))return "error";
  const terms=invoiceReservationTerms(cart.members.map((b,i)=>({name:views[i]!.campaignName!,amount:b.priceCents})));
  if(acceptance.data.displayedTerms!==terms)return "terms_changed";
  for(let attempt=0;attempt<3;attempt++) {
    const {data,error}=await db.rpc("confirm_invoice_cart",{
      p_hash:hashHoldToken(token),p_terms_version:INVOICE_TERMS_VERSION,p_terms_text:terms,
      p_references:Object.fromEntries(cart.members.map(b=>[b.id,newReference()])),
      p_amounts:Object.fromEntries(cart.members.map(b=>[b.id,b.priceCents])),
    });
    if(error?.code==="23505")continue;
    if(error)throw new Error("Could not confirm reservation");
    if(data==="confirmed"||data==="already_confirmed")await Promise.all(cart.members.map(b=>processOutboxForBooking(db,b.id).catch(()=>{})));
    return data;
  }
  return "error";
}
