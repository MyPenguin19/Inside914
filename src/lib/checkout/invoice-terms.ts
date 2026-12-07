import { formatPrice } from "@/lib/format";

export const INVOICE_TERMS_VERSION = "2026-12-07-invoice-1";
export function invoiceReservationTerms(areas: { name: string; amount: number }[]) {
  return `${areas.map(a => `${a.name}: ${formatPrice(a.amount)}`).join("\n")}\n\nI confirm my business details, category and artwork are correct. Each postcard accepts one business per category. No card or payment is required to reserve. When a postcard has 10 businesses, Inside914 will email me a separate Stripe invoice or payment link for the price shown for that campaign. I will pay through that link; this reservation does not authorize an automatic charge. Printing and mailing depend on payment and artwork approval. If a campaign does not fill, no payment is due. I can contact Inside914 to cancel before payment. Inside914 is operated by Inside Diagnostics LLC. I agree to the Advertising Terms, Privacy Policy, Reservation and Payment Policy and Cancellation and Refund Policy.`;
}
