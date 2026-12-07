import current from "./versions/2026-12-07-invoice-1.json";
// Public explanations of the existing reservation agreement. They do not replace
// versioned checkout consent or change the terms attached to earlier reservations.
export const POLICY_LINKS = [
  { slug: "terms", label: "Advertising terms", title: "Advertising Terms", description: "Read the Inside914 advertising terms for shared postcard campaigns in Westchester County, including advertiser responsibilities, artwork and payment conditions." },
  { slug: "reservation-policy", label: "Reservation policy", title: "Reservation and Cancellation Policy", description: "Review Inside914 reservation and cancellation terms, including campaign approval, payment timing, artwork deadlines and how selected areas are handled." },
  { slug: "payment-authorization", label: "Reservation and payment", title: "Reservation and Payment Policy", description: "Reserve an Inside914 postcard ad without a card. Learn about category exclusivity, invoices after ten businesses reserve, agreed prices and cancellations." },
  { slug: "cancellation-policy", label: "Cancellation and refunds", title: "Cancellation and Refund Policy", description: "Learn how to request an Inside914 cancellation and how refunds depend on payment, printer commitment, artwork approval and the status of each campaign." },
  { slug: "privacy", label: "Privacy policy", title: "Privacy Policy", description: "Read how Inside914 handles business contact information, reservation details, artwork and website analytics for its Westchester postcard advertising service." },
] as const;

export type PolicyDocument = {
  title: string;
  intro?: string;
  sections: { heading: string; blocks: { type: string; text?: string; items?: string[] }[] }[];
};

export const POLICY_SUMMARIES: Record<string, PolicyDocument> = {
  "payment-authorization": current.documents["payment-authorization"],
  "cancellation-policy": {
    title: "Cancellation and Refund Policy",
    intro: "Nothing is charged at reservation. This guide explains how cancellation and refund requests are handled at each stage, subject to the reservation terms you accepted. Each area in a multi-area reservation is considered separately.",
    sections: [
      { heading: "1. Canceling before payment", blocks: [{ type: "paragraph", text: "Request cancellation from your private reservation page or by contacting Info@inside914.com. A timely request received before payment collection and irreversible production commitment may be resolved without an advertising fee, as described in the reservation policy. Inside914 reviews the request and records the outcome. If an unpaid invoice has been sent, Inside914 reviews and voids it when cancellation is approved." }] },
      { heading: "2. If a campaign does not fill", blocks: [{ type: "paragraph", text: "An incomplete campaign cannot be charged. At its reservation deadline it closes to new reservations while Inside914 reviews cancellation or a revised deadline. A revised deadline does not silently extend your agreement. If the campaign is canceled before payment, no advertising fee is charged for that campaign." }] },
      { heading: "3. If a campaign is canceled after payment", blocks: [{ type: "paragraph", text: "If Inside914 cancels a campaign or cannot provide the agreed mailing service, amounts collected for the unfulfilled campaign are eligible for a full refund. You may instead accept a documented replacement mailing; a replacement is not imposed without your agreement." }, { type: "paragraph", text: "Approved refunds are returned to the original payment method where supported. The reservation policy describes the proposed processing standard, and your bank or payment processor may take additional time to post the credit." }] },
      { heading: "4. Artwork that cannot be approved", blocks: [{ type: "paragraph", text: "Inside914 may request corrected or replacement artwork and provides a reasonable correction opportunity when feasible before the artwork deadline. If acceptable artwork cannot be obtained and the campaign cannot proceed before payment, the affected reservation may be canceled without charge. If payment has occurred but production has not been committed, a full refund is available where the campaign cannot proceed." }] },
      { heading: "5. Customer cancellation after payment", blocks: [{ type: "paragraph", text: "If payment has been collected but the associated printer order has not been irrevocably committed, an eligible customer-requested cancellation receives a full refund of the advertising charge for that campaign. Payment and printer-order status must be verified first." }, { type: "paragraph", text: "After the printer order has been accepted and committed, production or mailing costs may no longer be recoverable. Voluntary cancellation does not automatically guarantee a refund. Inside914 reviews actual costs, service status and the accepted agreement. This does not remove remedies for failure to deliver the agreed service or rights that cannot lawfully be waived." }] },
      { heading: "6. How to request a cancellation", blocks: [{ type: "list", items: ["Use the change or cancellation request option on your private reservation page, or email Info@inside914.com.", "Include your reservation reference, business name, the affected area or campaign, and what you would like changed.", "Check your reservation status and follow up with us if you have not received a response."] }, { type: "paragraph", text: "Submitting a request does not automatically reverse a payment or cancel a committed printer order. Qualifying requests affecting authorization or production must be reviewed before the affected action proceeds. Historical reservations remain governed by their originally accepted terms unless an appropriate new agreement is obtained." }] },
    ],
  },
};
