"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { buttonClass } from "@/components/ui/button";
import { Notice } from "@/components/ui/primitives";
import { checkoutMessage } from "@/lib/checkout/messages";
import { INVOICE_TERMS_VERSION } from "@/lib/checkout/invoice-terms";

export function InvoiceConfirmation({terms,action}:{terms:string;action:(input:unknown)=>Promise<{outcome:string}>}) {
  const router=useRouter();
  const [accepted,setAccepted]=useState(false);
  const [error,setError]=useState("");
  const [pending,start]=useTransition();
  return <form className="space-y-4" onSubmit={event=>{
    event.preventDefault();
    if(pending)return;
    if(!accepted){setError("consent_required");return;}
    setError("");
    start(async()=>{
      try {
        const result=await action({accepted:true,termsVersion:INVOICE_TERMS_VERSION,displayedTerms:terms});
        if(["confirmed","already_confirmed"].includes(result.outcome)){router.push("/book/cart");router.refresh();}
        else setError(result.outcome);
      } catch {setError("error");}
    });
  }}>
    <div className="space-y-1">
      <h2 className="font-semibold">When you’ll pay</h2>
      <p className="text-sm">No card is needed today. When a postcard has 10 businesses, we’ll email you an invoice or payment link for that area. If it doesn’t fill, you owe nothing. You won’t be charged automatically.</p>
    </div>
    <details className="space-y-3 text-sm">
      <summary className="cursor-pointer font-medium text-accent">Reservation terms and policies</summary>
      <p data-testid="checkout-consent" className="whitespace-pre-line text-sm leading-relaxed">{terms}</p>
      <p className="text-sm"><Link href="/legal/terms" target="_blank" rel="noreferrer" className="underline">Advertising Terms</Link> · <Link href="/legal/privacy" target="_blank" rel="noreferrer" className="underline">Privacy Policy</Link> · <Link href="/legal/payment-authorization" target="_blank" rel="noreferrer" className="underline">Reservation and Payment Policy</Link> · <Link href="/legal/cancellation-policy" target="_blank" rel="noreferrer" className="underline">Cancellation and Refund Policy</Link></p>
    </details>
    <label className="flex cursor-pointer items-start gap-3"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-accent" required /><span>I confirm my details and artwork are correct and agree to the reservation terms.</span></label>
    {error&&<Notice tone="danger" role="alert">{checkoutMessage(error)}</Notice>}
    <button type="submit" className={buttonClass("primary", "md", "w-full sm:w-auto")} disabled={pending || !accepted}>{pending?"Reserving…":"Confirm reservation · $0 today"}</button>
    <p className="text-sm text-muted">We’ll email your confirmation and private reservation link.</p>
  </form>;
}
