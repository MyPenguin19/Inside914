import { CartHoldTimer } from "@/components/booking/checkout-timer";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BookingSteps } from "@/components/booking/booking-steps";
import { ContactForm } from "@/components/checkout/contact-form";
import { createAdminClient } from "@/lib/supabase/admin";
import { CART_COOKIE, ownedCart, cartGate, cartExpired } from "@/lib/booking/cart";
import { submitCartContact } from "../actions";
export default function Page() {
  return <><SiteHeader /><main id="main-content" tabIndex={-1} className="page-width public-page flex-1"><div className="mx-auto max-w-3xl"><BookingSteps current={2} /><Details /></div></main><SiteFooter /></>;
}
async function Details() {
  // Defer database initialization until this request-only boundary (including Preview builds).
  const token = (await cookies()).get(CART_COOKIE)?.value;
  const admin=createAdminClient();
  const cart = await ownedCart(admin, token);
  if (!cart || cartExpired(cart.members) || cart.members.every(b=>b.status==="reserved")) redirect("/book/cart");
  const invoice=cart.members.every(b=>b.paymentFlow==="manual_invoice");
  if(!invoice && cartGate(cart.members))redirect("/book/cart");
  const [categories,directory]=invoice?await Promise.all([
    admin.from("advertising_categories").select("id,name").order("name"),
    admin.from("booking_contacts").select("directory_opt_in_at").eq("booking_id",cart.members[0].id).maybeSingle(),
  ]):[null,null];
  if(categories?.error)throw new Error("Could not load business categories");
  const contact = cart.members[0].contact;
  if(directory?.error)throw new Error("Could not load directory preference");
  return <section className="mt-5 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="public-title">Your business details</h1>
      <CartHoldTimer extensionUsed={cart.members.some(b=>b.holdExtensions>0)} expiresAt={cart.members.map(b=>b.holdExpiresAt!).sort()[0]}/>
    </div>
    {invoice ? cart.members.length > 1 && <p className="text-sm">These details apply to all selected areas.</p>
      : <p>Your existing reservation keeps its original payment terms.</p>}
    <ContactForm backHref={invoice ? "/areas" : "/book/cart"} action={submitCartContact} directoryOptIn={invoice ? !!directory?.data?.directory_opt_in_at : undefined} categories={categories?.data ?? undefined} hideCategory={!invoice} submitLabel={invoice ? cartGate(cart.members) ? "Continue to artwork" : "Review and confirm" : "Continue to save card"} initial={{ businessName: contact?.business_name ?? "", contactName: contact?.contact_name ?? "", email: contact?.email ?? "", phone: contact?.phone ?? "", website: contact?.website ?? "", category: cart.members[0].categoryId ?? "" }} />
  </section>;
}
