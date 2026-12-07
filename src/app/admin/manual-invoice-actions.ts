"use server";
import { z } from "zod";
import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/admin/auth";
import { ManualInvoiceInput } from "@/lib/admin/manual-invoice";
import type { ActionResult } from "./admin-actions";

export async function recordManualInvoice(_previous:ActionResult,form:FormData):Promise<ActionResult> {
  const {supabase}=await requireAdmin();
  const parsed=ManualInvoiceInput.safeParse(Object.fromEntries(form));
  if(!parsed.success)return {message:parsed.error.issues[0]?.message??"Review the invoice details."};
  const p=parsed.data;
  const {error}=await supabase.rpc("admin_record_manual_invoice",{p_booking_id:p.bookingId,p_status:p.status,p_url:p.url,p_reference:p.reference,p_note:p.note});
  if(error)return {message:error.message==="campaign_not_full"?"Wait until all 10 businesses have reserved before recording an invoice as sent or paid.":error.message==="mark_invoice_sent_first"?"Record the invoice as sent before marking it paid.":"Could not update this invoice. Check the status, link and note. A paid invoice must be recorded as refunded before cancellation."};
  refresh();
  return {ok:true,message:"Invoice record updated. This records your entry; no payment or email was sent."};
}
export async function classifyBusiness(_previous:ActionResult,form:FormData):Promise<ActionResult> {
  const {supabase}=await requireAdmin();
  const parsed=z.object({bookingId:z.uuid(),categoryId:z.string().min(1).max(80)}).safeParse(Object.fromEntries(form));
  if(!parsed.success)return {message:"Choose the business category."};
  const {error}=await supabase.rpc("admin_classify_business",{p_booking_id:parsed.data.bookingId,p_category_id:parsed.data.categoryId});
  if(error)return {message:error.code==="23505"?"Another business already has this category on the postcard.":"Could not assign this category. Refresh and try again."};
  refresh();return {ok:true,message:"Business category recorded."};
}
