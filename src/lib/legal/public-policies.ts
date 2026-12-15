import current from "./versions/2026-12-07-invoice-1.json";

// Public explanations of the existing reservation agreement. They do not replace
// versioned checkout consent or change the terms attached to earlier reservations.
export const POLICY_LINKS = [
  { slug: "terms", label: "Advertising terms", title: "Advertising Terms", description: "Review what you agree to when you reserve an Inside914 ad, from choosing a category and submitting artwork to paying for your spot." },
  { slug: "reservation-policy", label: "Reservation policy", title: "Reservation and Cancellation Policy", description: "Learn when an Inside914 hold becomes a reservation, how to request changes and when a cancellation qualifies for a refund." },
  { slug: "payment-authorization", label: "Reservation and payment", title: "Reservation and Payment Policy", description: "Reserve an Inside914 ad without a credit card. See when we send an invoice, what you pay for each area and what happens if a postcard doesn’t fill." },
  { slug: "cancellation-policy", label: "Cancellation and refunds", title: "Cancellation and Refund Policy", description: "Find out how to cancel an Inside914 ad and how payment, artwork approval and the status of the print order affect your refund." },
  { slug: "privacy", label: "Privacy policy", title: "Privacy Policy", description: "Learn how Inside914 uses your contact details and artwork, what appears in the public directory and how to request a correction." },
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
    intro: "You pay nothing when you reserve. If you need to cancel, your options depend on whether you’ve paid and whether we can still stop the print order. We review each area separately under the terms you accepted.",
    sections: [
      {
        heading: "1. Canceling before payment",
        blocks: [
          { type: "paragraph", text: "Request a cancellation on your private reservation page or email Info@inside914.com with your reservation reference." },
          { type: "paragraph", text: "Send your request before you pay and before the print order is final. We’ll review it and record the outcome. If we approve your cancellation before payment, we’ll release your spot at no charge and void any unpaid invoice for that campaign." },
        ],
      },
      {
        heading: "2. If the postcard doesn’t fill",
        blocks: [
          { type: "paragraph", text: "You owe nothing for a postcard that doesn’t fill. At the deadline, we close reservations and decide whether to cancel the campaign or propose a new date." },
          { type: "paragraph", text: "A new deadline doesn’t automatically extend your agreement. Your original terms apply unless you agree to a change." },
        ],
      },
      {
        heading: "3. If we cancel after you’ve paid",
        blocks: [
          { type: "paragraph", text: "If we cancel a campaign or can’t provide the agreed mailing, you’re eligible for a full refund for that campaign. You can choose a replacement mailing instead. We’ll document the change and proceed only with your agreement." },
          { type: "paragraph", text: "We return approved refunds to the original payment method when possible. The reservation policy explains our proposed processing time. Your bank or payment processor may take longer to post the credit." },
        ],
      },
      {
        heading: "4. If we can’t approve your artwork",
        blocks: [
          { type: "paragraph", text: "We may ask you to correct or replace your ad. When possible, we’ll give you a reasonable opportunity to make changes before the artwork deadline." },
          { type: "paragraph", text: "If we still can’t approve the artwork and the campaign can’t go ahead, we may cancel an unpaid reservation at no charge. If you’ve already paid and we haven’t committed to production, a full refund is available." },
        ],
      },
      {
        heading: "5. Canceling after payment",
        blocks: [
          { type: "paragraph", text: "**Before the print order is final.** We’ll check your payment and the status of the print order. If your cancellation qualifies and we haven’t made an irreversible commitment to the printer, you’ll receive a full refund of the advertising fee for that campaign." },
          { type: "paragraph", text: "**After the print order is final.** We may be unable to recover printing or mailing costs. A refund for a voluntary cancellation isn’t guaranteed. We’ll review the actual costs, the work completed, your agreement and applicable law." },
          { type: "paragraph", text: "You keep your remedies if we fail to provide the agreed service, along with any rights the law protects from waiver." },
        ],
      },
      {
        heading: "6. How to request a cancellation",
        blocks: [
          { type: "ordered", items: [
            "Use the change or cancellation option on your private reservation page, or email Info@inside914.com.",
            "Include your reservation reference, business name, the area or campaign and the change you want.",
            "Check your reservation status and follow up if you haven’t heard from us.",
          ] },
          { type: "paragraph", text: "Submitting a request won’t automatically reverse a payment or cancel a final print order. We must resolve qualifying requests that affect authorization or production before taking the affected action." },
          { type: "paragraph", text: "Earlier reservations keep their original terms unless you accept a new agreement." },
        ],
      },
    ],
  },
};
