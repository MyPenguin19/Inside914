import { z } from "zod";

export const MANUAL_INVOICE_LABELS: Record<string,string> = {
  unbilled:"Not invoiced", sent:"Invoice sent", paid:"Marked paid", void:"Invoice voided", refunded:"Marked refunded",
};
export const ManualInvoiceInput=z.object({
  bookingId:z.uuid(),status:z.enum(["unbilled","sent","paid","void","refunded"]),
  url:z.string().trim().max(2000).refine(value=>{
    if(!value)return true;
    try {const url=new URL(value);return url.protocol==="https:"&&!url.username&&!url.password&&!url.port&&["invoice.stripe.com","pay.stripe.com","buy.stripe.com"].includes(url.hostname)&&url.pathname.length>1;} catch {return false;}
  },"Use an https Stripe invoice or payment link."),
  reference:z.string().trim().max(200),note:z.string().trim().min(1).max(1000),
}).refine(v=>!["sent","paid"].includes(v.status)||!!(v.url||v.reference),"Add the invoice link or reference.");
