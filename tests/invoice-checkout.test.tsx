import { afterEach, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { InvoiceConfirmation } from "@/components/checkout/invoice-confirmation";
import { invoiceReservationTerms, INVOICE_TERMS_VERSION } from "@/lib/checkout/invoice-terms";
import { ManualInvoiceInput } from "@/lib/admin/manual-invoice";
import { reservationConfirmedEmail } from "@/lib/email/reservation-confirmed";
import { reservationCancelledEmail } from "@/lib/email/reservation-cancelled";
const {push,refresh}=vi.hoisted(()=>({push:vi.fn(),refresh:vi.fn()}));
vi.mock("next/navigation",()=>({useRouter:()=>({push,refresh})}));
afterEach(()=>{cleanup();vi.clearAllMocks();});
const terms=invoiceReservationTerms([{name:"Central January",amount:44900},{name:"Southern January",amount:39900}]);
test("confirmation needs explicit agreement and safely retries a failed request",async()=>{
 const action=vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({outcome:"confirmed"});
 render(<InvoiceConfirmation terms={terms} action={action}/>);
 const button=screen.getByRole("button",{name:"Confirm reservation · $0 today"});
 expect(button).toHaveProperty("disabled",true);
 fireEvent.click(screen.getByRole("checkbox"));fireEvent.click(button);
 expect(await screen.findByRole("alert")).toBeTruthy();expect(push).not.toHaveBeenCalled();
 await waitFor(()=>expect(button).toHaveProperty("disabled",false));fireEvent.click(button);
 await waitFor(()=>expect(push).toHaveBeenCalledWith("/book/cart"));
 expect(action).toHaveBeenLastCalledWith({accepted:true,termsVersion:INVOICE_TERMS_VERSION,displayedTerms:terms});
 expect(document.querySelector('iframe')).toBeNull();
});
test("a changed price or terms does not navigate to confirmation",async()=>{
 render(<InvoiceConfirmation terms={terms} action={async()=>({outcome:"terms_changed"})}/>);
 fireEvent.click(screen.getByRole("checkbox"));fireEvent.click(screen.getByRole("button"));
 expect(await screen.findByRole("alert")).toBeTruthy();expect(push).not.toHaveBeenCalled();
});
test("invoice terms identify each campaign price and explain separate manual payment",()=>{
 expect(terms).toContain("Central January: $449\nSouthern January: $399");
 expect(terms).toContain("does not authorize an automatic charge");expect(terms).toContain("10 businesses");
});
test.each(["javascript:alert(1)","http://invoice.stripe.com/i/x","https://invoice.stripe.com.evil.test/i/x","https://evil.test/invoice.stripe.com","https://user@invoice.stripe.com/i/x","https://invoice.stripe.com:444/i/x"])("rejects unsafe invoice URL %s",url=>{
 expect(ManualInvoiceInput.safeParse({bookingId:crypto.randomUUID(),status:"sent",url,reference:"",note:"Emailed"}).success).toBe(false);
});
test("invoice tracking accepts genuine Stripe links or references and requires a note",()=>{
 const base={bookingId:crypto.randomUUID(),status:"sent",url:"https://invoice.stripe.com/i/fixture",reference:"",note:"Verified by owner"};
 expect(ManualInvoiceInput.safeParse(base).success).toBe(true);
 expect(ManualInvoiceInput.safeParse({...base,url:"",reference:"INV-2026-1"}).success).toBe(true);
 expect(ManualInvoiceInput.safeParse({...base,note:""}).success).toBe(false);
 expect(ManualInvoiceInput.safeParse({...base,url:""}).success).toBe(false);
});
const email={businessName:"Example <script>",contactName:"Owner",reference:"IN914-ABCD23",zoneName:"Central",issueMonth:"2027-01-01",households:5000,artworkDeadline:"2026-12-21",side:"front" as const,positions:["F1"],size:"standard" as const,priceCents:44900,reservationUrl:"https://inside914.com/reservation/access#private",supportEmail:"Info@inside914.com"};
test("new confirmation emails describe invoicing and escape customer content",()=>{
 const result=reservationConfirmedEmail({...email,paymentFlow:"manual_invoice"});
 expect(result.text).toContain("$449");expect(result.text).toContain("separate Stripe invoice");
 expect(result.text).not.toContain("attempt the authorized charge");expect(result.html).not.toContain("<script>");
 expect(reservationConfirmedEmail(email).text).toContain("attempt the authorized charge");
});
test("refunded manual cancellations do not falsely claim nothing was charged",()=>{
 const result=reservationCancelledEmail({...email,paymentFlow:"manual_invoice",invoiceStatus:"refunded",card:"none"});
 expect(result.text).toContain("Refund recorded");expect(result.text).not.toContain("You have not been charged");
});
