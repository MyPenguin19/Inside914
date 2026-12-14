"use client";
import { useActionState } from "react";
import { recordManualInvoice, classifyBusiness } from "@/app/admin/manual-invoice-actions";
import { TextField, SelectField } from "@/components/ui/field";
import { buttonClass } from "@/components/ui/button";
import { Notice } from "@/components/ui/primitives";
import { MANUAL_INVOICE_LABELS } from "@/lib/admin/manual-invoice";
import type { AdminBooking } from "@/lib/admin/metrics";

export function ManualInvoiceForm({booking}:{booking:AdminBooking}) {
  const [state,action,pending]=useActionState(recordManualInvoice,{});
  const invoice=booking.invoice;
  return <form action={action} className="mt-4 space-y-4">
    <input type="hidden" name="bookingId" value={booking.id}/>
    <p className="text-sm text-muted">When all 10 spots fill, send the invoice in Stripe. Add its link or reference here and save it as sent. Mark it paid only after you verify payment. Stripe doesn’t sync here.</p>
    <div className="grid gap-4 sm:grid-cols-2">
      <SelectField id="invoice-status" name="status" label="Invoice status" defaultValue={invoice?.status??"unbilled"}>{Object.entries(MANUAL_INVOICE_LABELS).map(([value,label])=><option key={value} value={value}>{label}</option>)}</SelectField>
      <TextField id="invoice-reference" name="reference" label="Invoice reference" defaultValue={invoice?.invoice_reference??""} optional />
    </div>
    <TextField id="invoice-url" name="url" type="url" label="Stripe invoice or payment link" defaultValue={invoice?.invoice_url??""} optional />
    <TextField id="invoice-note" name="note" label="Record a note" required maxLength={1000} hint="For example, invoice emailed or payment verified in Stripe." />
    {state.message&&<Notice tone={state.ok?"success":"danger"} role="status">{state.message}</Notice>}
    <button disabled={pending} className={buttonClass("primary")} type="submit">{pending?"Saving…":"Save invoice record"}</button>
  </form>;
}
export function ClassifyBusinessForm({bookingId,categories}:{bookingId:string;categories:{id:string;name:string}[]}) {
  const [state,action,pending]=useActionState(classifyBusiness,{});
  return <form action={action} className="mt-4 space-y-3"><input type="hidden" name="bookingId" value={bookingId}/>
    <SelectField id="legacy-category" name="categoryId" label="Business category" required defaultValue=""><option value="">Choose category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</SelectField>
    <p className="text-sm text-muted">Assign categories to existing businesses before accepting new reservations on this postcard.</p>
    {state.message&&<Notice tone={state.ok?"success":"danger"} role="status">{state.message}</Notice>}
    <button disabled={pending} className={buttonClass("secondary")}>Save category</button>
  </form>;
}
