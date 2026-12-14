import Link from "next/link";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { MarketingPageSeo } from "@/components/marketing/page-seo";
import { PriceComparison } from "@/components/marketing/advertising-details";
import { MARKETING_PAGES } from "@/lib/marketing-content";
import { marketingMetadata } from "@/lib/seo";
import { postcardService } from "@/lib/structured-data";

const copy = MARKETING_PAGES["/pricing"];
export const metadata = marketingMetadata("/pricing", copy.title, copy.description);

export default function PricingPage() {
  return <MarketingPage path="/pricing" title="Postcard advertising pricing." intro="Choose one space per Westchester area. Each price includes printing and postage.">
    <MarketingPageSeo path="/pricing" mainEntity={{ "@id": postcardService["@id"] }} entities={[postcardService]} />
    <section className="grid items-center gap-5 border-b border-line bg-background-soft px-3 py-6 sm:px-5 md:grid-cols-[2fr_3fr] lg:gap-8">
      <div>
        <h2 className="section-title">Pricing per area</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">Each postcard has 10 spots. Sizes show width × height in inches.</p>
        <Link href="/our-postcard" className="content-link inline-flex min-h-11 items-center text-sm">See both sides of the postcard</Link>
      </div>
      <PriceComparison />
    </section>
    <div className="grid gap-5 pt-5 md:grid-cols-3 md:gap-8">
      <section>
        <h2 className="section-title">What’s included</h2>
        <p className="mt-2 leading-relaxed text-muted">Upload your artwork for the spot you choose. Follow each campaign on your private reservation page. We confirm mailing routes, household counts and dates for each area.</p>
      </section>
      <section>
        <h2 className="section-title">When you pay</h2>
        <p className="mt-2 leading-relaxed text-muted">When all 10 spots fill, we email a Stripe invoice or payment link for the agreed price. Printing and mailing follow payment and artwork approval.</p>
      </section>
      <section>
        <h2 className="section-title">Multiple areas</h2>
        <p className="mt-2 leading-relaxed text-muted">Pick a spot and artwork for each <Link href="/areas" className="content-link">advertising area</Link>. Review your combined total before reserving. Each campaign fills and bills separately.</p>
      </section>
    </div>
    <p className="mt-5 text-sm leading-relaxed text-muted">For cancellation terms, read the <Link href="/legal/reservation-policy" className="content-link">reservation policy</Link> or <Link href="/contact" className="content-link">contact us</Link>.</p>
  </MarketingPage>;
}
