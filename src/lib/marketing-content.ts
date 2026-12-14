// Public editorial copy only. Actual campaign prices are resolved by lib/pricing.ts.
import { SQUARE_PRODUCT } from "./booking/square-product";
import { placementDimensions, POSTCARD_LAYOUT_V2 } from "./print/layouts";
export const ADVERTISED_FRONT_DIMENSIONS = placementDimensions(POSTCARD_LAYOUT_V2.paidSlots.find(slot => slot.side === "front")!);
export const ADVERTISED_BACK_DIMENSIONS = placementDimensions(POSTCARD_LAYOUT_V2.paidSlots.find(slot => slot.side === "back")!);
export const ADVERTISED_PRICE = SQUARE_PRODUCT.priceCents / 100;
export const ADVERTISED_BACK_PRICE = SQUARE_PRODUCT.backPriceCents / 100;
export const ADVERTISED_BACK_PRICE_LABEL = `$${ADVERTISED_BACK_PRICE}`;
export const ADVERTISED_PRICE_LABEL = `$${ADVERTISED_PRICE}`;
export const HOME_INTRO = "Choose the areas you serve. Share a postcard with nine other local businesses, one per category.";

export const MARKETING_NAV = [
  { href: "/how-it-works", label: "How It Works" },
  { href: "/areas", label: "Advertising Areas" },
  { href: "/pricing", label: "Pricing" },
  { href: "/our-postcard", label: "Our Postcard" },
  { href: "/directory", label: "Directory" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
] as const;

export const MARKETING_PAGES = {
  "/directory": { title: "Westchester Business Directory", description: "Discover local businesses in the Inside914 community. Search our Westchester business directory by category, business name and advertising area." },
  "/about": { title: "About Our Westchester Advertising Business", description: "Meet Inside914, operated by Inside Diagnostics LLC in Briarcliff Manor, NY. Learn how shared postcards connect businesses with Westchester communities." },
  "/": { title: "Westchester Postcard Advertising", description: "Explore shared postcard advertising for Westchester County businesses. Compare four local areas, learn how reservations work and plan your next campaign." },
  "/how-it-works": { title: "How Shared Postcard Advertising Works", description: "Learn how Inside914 shared postcard campaigns work in Westchester: choose areas, select an ad position, upload artwork and reserve with nothing charged today." },
  "/areas": { title: "Westchester Advertising Areas", description: "Compare Central, Southern, Northern and Eastern Westchester advertising areas. Explore the map, proposed communities, campaign prices and postcard positions." },
  "/pricing": { title: "Postcard Advertising Pricing in Westchester", description: `Compare Inside914 postcard ads: ${ADVERTISED_PRICE_LABEL} for a front space or ${ADVERTISED_BACK_PRICE_LABEL} for a smaller back space per Westchester area. Reserve with $0 charged today.` },
  "/our-postcard": { title: "Shared Postcard Layout & Sample Ads", description: "Flip through an Inside914 sample postcard. See six front ad spaces, four back spaces and the mailing panel, then plan artwork for your Westchester campaign." },
  "/faq": { title: "Westchester Postcard Advertising FAQ", description: "Get answers about Inside914 postcard advertising: reservations, payment timing, artwork changes, mailing areas and what happens when a campaign does not fill." },
  "/contact": { title: "Contact Us for Westchester Advertising", description: "Contact Inside914 about postcard advertising in Westchester County. Send a message, email Info@inside914.com or call 914-879-5022 to get in touch." },
} as const;

export const CAMPAIGN_STEPS = [
  { title: "Choose your areas and spots", shortTitle: "Pick your areas", body: "Choose a front or back spot in each area.", detail: "Compare the Westchester areas with the places your business serves. Choose an available spot and review its price. Each area runs as a separate campaign." },
  { title: "Add your business details", shortTitle: "Add your details", body: "Enter your contact details and business category.", detail: "Tell us your business name, contact name, email and phone number. Choose your main service from the fixed category list. Each postcard accepts only one business per category." },
  { title: "Upload and edit your artwork", shortTitle: "Preview your ad", body: "Upload your artwork and adjust it to fit.", detail: "Use the existing artwork editor to crop, drag and zoom until your ad fits. Use the same image or a different one in each area, then save every ad." },
  { title: "Confirm without a card", shortTitle: "Reserve your spot", body: "We’ll email a payment link when all 10 spots fill.", detail: "Review and confirm your reservation. No credit card is needed. Your confirmation email includes a private reservation link. Once all 10 businesses have reserved on a postcard, we send each business a separate Stripe invoice or payment link. Printing and mailing follow payment and artwork approval." },
] as const;

export const ADVERTISING_FAQ = [
  { q: "Can my business join the Westchester Business Directory?", a: "Yes. Choose the optional directory listing when entering your business details. There is no additional fee. With your consent, your name, category and website may be published after payment and mailing, or with Inside914’s approval even if the postcard does not fill or mail. Your listing can remain after the campaign ends. Contact and reservation records stay private. Contact us to update or remove your listing." },
  { q: "Can two businesses in the same category share a postcard?", a: "No. Each postcard accepts one business per category, so two plumbers cannot be on the same card. Choose your principal service from our fixed category dropdown. The rule applies separately to each postcard." },
  { q: "How much does a postcard ad cost?", a: `A front advertising space is ${ADVERTISED_PRICE_LABEL} per area. A smaller back space is ${ADVERTISED_BACK_PRICE_LABEL} per area. Choose one position in each selected area and review your combined total before reserving. Nothing is charged today.` },
  { q: "How does shared mail work?", a: "Multiple local businesses share one professionally printed postcard mailed within a selected Westchester area. Each campaign has 10 paid advertising spaces. Choose one or multiple areas, with a separate position and artwork for each." },
  { q: "When am I charged?", a: "No card or payment is required when you reserve. Once a postcard has 10 businesses, we email each business a separate Stripe invoice or payment link. You pay through that link. Each area is handled independently; there is no automatic charge." },
  { q: "What if the postcard doesn't fill?", a: "You are not charged for an area unless its campaign fills and is approved. If it isn't fully reserved by its deadline, new reservations close while Inside914 reviews cancellation or revised dates. Other selected areas are handled independently." },
  { q: "What happens after I reserve?", a: "You receive a confirmation email with a private link to your reservation. Each area moves from reservation to artwork review, a filled campaign, final preparation, payment, and mailing. Follow progress on your private campaign page." },
  { q: "Can I change my artwork?", a: "Yes. Before reserving, you can replace or adjust your artwork. After reserving, contact us for help with changes before the applicable artwork deadline and final approval or production lock." },
  { q: "Can I advertise in more than one area?", a: "Yes. Choose one or more available areas. Each has its own position, artwork, agreed price and campaign status. You can use the same artwork across areas or tailor it to each one." },
  { q: "Where will the postcard be mailed?", a: "Inside914 organizes campaigns into Central, Southern, Northern and Eastern Westchester. The map and community guides show proposed groupings. Final postal routes, household quantities and mailing dates are confirmed for the individual campaign; an area name does not mean every address in that region receives a postcard." },
  { q: "How many advertising spaces are on the postcard?", a: "The shared layout has 10 paid advertising spaces: six on the front and four on the back. The back also includes an Inside914 panel and a reserved mailing panel. The interactive sample shows how these parts fit together." },
  { q: "What size is each advertising space?", a: `Front spaces are ${ADVERTISED_FRONT_DIMENSIONS}; the smaller back spaces are ${ADVERTISED_BACK_DIMENSIONS} (width × height, in inches). These are individual ad sizes on the 9″ × 6″ postcard. Review your selected campaign’s dimensions and artwork preview before confirming.` },
  { q: "Does the sample card show actual advertisers?", a: "The sample uses illustrative business names and artwork to explain the layout. It does not show live availability or a final campaign proof. Use the advertising areas page to see available campaign positions." },
] as const;

// Pricing is already on the page. Keep the four campaign questions in both homepage formats.
export const HOME_FAQ = [
  ADVERTISING_FAQ[3],
  ADVERTISING_FAQ[1],
  ADVERTISING_FAQ[4],
  ADVERTISING_FAQ[5],
];
