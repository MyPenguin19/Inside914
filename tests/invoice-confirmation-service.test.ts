import { beforeEach, expect, test, vi } from "vitest";
vi.mock("server-only",()=>({}));
const {owned,gate,view,outbox,stripe}=vi.hoisted(()=>({owned:vi.fn(),gate:vi.fn(),view:vi.fn(),outbox:vi.fn(),stripe:vi.fn(()=>{throw Error("Stripe must not initialize");})}));
vi.mock("@/lib/booking/cart",()=>({ownedCart:owned,cartGate:gate}));
vi.mock("@/lib/checkout/service",()=>({newReference:()=>"IN914-ABC234"}));
vi.mock("@/lib/checkout/reservation",()=>({getReservationView:view}));
vi.mock("@/lib/email/outbox",()=>({processOutboxForBooking:outbox}));
vi.mock("@/lib/checkout/stripe",()=>({getStripe:stripe}));
import { confirmInvoiceCart } from "@/lib/booking/invoice-cart";
import { invoiceReservationTerms, INVOICE_TERMS_VERSION } from "@/lib/checkout/invoice-terms";
const member={id:"booking",paymentFlow:"manual_invoice",status:"pending",categoryId:"plumbing",priceCents:44900};
const input={accepted:true,termsVersion:INVOICE_TERMS_VERSION,displayedTerms:invoiceReservationTerms([{name:"January Central",amount:44900}])};
const rpc=vi.fn(),db={rpc} as never;
beforeEach(()=>{vi.clearAllMocks();owned.mockResolvedValue({id:"cart",members:[member]});gate.mockReturnValue(null);view.mockResolvedValue({campaignName:"January Central"});rpc.mockResolvedValue({data:"confirmed",error:null});outbox.mockResolvedValue(["sent"]);});
test("requires the owner's cookie and exact displayed terms before database confirmation",async()=>{
 expect(await confirmInvoiceCart(db,undefined,input)).toBe("no_hold");
 expect(await confirmInvoiceCart(db,"secret",{...input,accepted:false})).toBe("consent_required");
 expect(await confirmInvoiceCart(db,"secret",{...input,displayedTerms:input.displayedTerms.replace("$449","$1")})).toBe("terms_changed");
 expect(rpc).not.toHaveBeenCalled();
});
test("uses server prices, hashed ownership and category without constructing Stripe",async()=>{
 expect(await confirmInvoiceCart(db,"private-token",input)).toBe("confirmed");
 expect(rpc).toHaveBeenCalledWith("confirm_invoice_cart",expect.objectContaining({p_amounts:{booking:44900},p_terms_version:INVOICE_TERMS_VERSION,p_terms_text:input.displayedTerms}));
 expect(rpc.mock.calls[0][1].p_hash).not.toBe("private-token");expect(stripe).not.toHaveBeenCalled();expect(outbox).toHaveBeenCalledWith(db,"booking");
});
test("a queued-email failure cannot undo a confirmed booking",async()=>{
 outbox.mockRejectedValueOnce(new Error("Resend unavailable"));expect(await confirmInvoiceCart(db,"secret",input)).toBe("confirmed");
});
test("retries after confirmation do not create invoices or confirmation emails twice",async()=>{
 owned.mockResolvedValue({id:"cart",members:[{...member,status:"reserved"}]});
 expect(await confirmInvoiceCart(db,"secret",input)).toBe("already_confirmed");expect(rpc).not.toHaveBeenCalled();expect(outbox).not.toHaveBeenCalled();
});
test("artwork, category and legacy card flows cannot bypass their gates",async()=>{
 gate.mockReturnValueOnce("artwork_missing");expect(await confirmInvoiceCart(db,"secret",input)).toBe("artwork_missing");
 owned.mockResolvedValueOnce({id:"cart",members:[{...member,categoryId:null}]});expect(await confirmInvoiceCart(db,"secret",input)).toBe("category_required");
 owned.mockResolvedValueOnce({id:"cart",members:[{...member,paymentFlow:"saved_card"}]});expect(await confirmInvoiceCart(db,"secret",input)).toBe("not_pending");
 expect(rpc).not.toHaveBeenCalled();
});
