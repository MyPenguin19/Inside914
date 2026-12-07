import { BookingLoading } from "@/components/booking/booking-loading";
import { CartHoldTimer } from "@/components/booking/cart-hold-timer";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { BookingSteps } from "@/components/booking/booking-steps";
import { ContactForm } from "@/components/checkout/contact-form";
import { createAdminClient } from "@/lib/supabase/admin";
import { CART_COOKIE, ownedCart, cartGate, cartExpired } from "@/lib/booking/cart";
import { submitCartContact } from "../actions";
export default function Page() {
  return <><SiteHeader /><main id="main-content" tabIndex={-1} className="page-width flex-1 py-8"><BookingSteps current={2} /><Suspense fallback={<BookingLoading step={2} title="Your business details" message="Loading your business details…" showSteps={false} form />}><Details /></Suspense></main><SiteFooter /></>;
}
async function Details() {
  // Defer database initialization until this request-only boundary (including Preview builds).
  const token = (await cookies()).get(CART_COOKIE)?.value;
  const admin=createAdminClient();
  const cart = await ownedCart(admin, token);
  if (!cart || cartExpired(cart.members) || cart.members.every(b=>b.status==="reserved")) redirect("/book/cart");
  const invoice=cart.members.every(b=>b.paymentFlow==="manual_invoice");
  if(!invoice && cartGate(cart.members))redirect("/book/cart");
  const categories=invoice?await admin.from("advertising_categories").select("id,name").order("name"):null;
  if(categories?.error)throw new Error("Could not load business categories");
  const contact = cart.members[0].contact;
  return <section className="mt-6 max-w-xl space-y-5"><CartHoldTimer extensionUsed={cart.members.some(b=>b.holdExtensions>0)} expiresAt={cart.members.map(b=>b.holdExpiresAt!).sort()[0]}/><h1 className="text-3xl font-semibold">Your business details</h1>
    <p>{invoice ? "Use one business and contact for all selected areas. Each postcard accepts one business per category. No card is required." : "Use one business and contact for all selected areas. Your existing reservation keeps its original payment terms."}</p>
    <ContactForm action={submitCartContact} categories={categories?.data ?? undefined} hideCategory={!invoice} submitLabel={invoice?"Continue to artwork":"Continue to save card"} initial={{ businessName: contact?.business_name ?? "", contactName: contact?.contact_name ?? "", email: contact?.email ?? "", phone: contact?.phone ?? "", website: contact?.website ?? "", category: cart.members[0].categoryId ?? "" }} />
    <Link href={invoice?"/areas":"/book/cart"} className="underline">Back to your selection</Link></section>;
}
