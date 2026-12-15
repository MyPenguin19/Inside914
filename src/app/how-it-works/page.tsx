import Link from "next/link";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { MarketingPageSeo } from "@/components/marketing/page-seo";
import { CampaignSteps } from "@/components/marketing/advertising-details";
import { MARKETING_PAGES } from "@/lib/marketing-content";
import { marketingMetadata } from "@/lib/seo";

const copy = MARKETING_PAGES["/how-it-works"];
export const metadata = marketingMetadata("/how-it-works", copy.title, copy.description);

export default function HowItWorksPage() {
  return <MarketingPage path="/how-it-works" title="How shared postcard advertising works." intro="Pick the Westchester areas you serve and share the cost of printing and mailing with nine other local businesses.">
    <MarketingPageSeo path="/how-it-works" />
    <CampaignSteps detailed />
    <div className="grid gap-5 pt-8 md:grid-cols-[3fr_2fr] md:gap-14">
      <section>
        <h2 className="section-title">After you reserve</h2>
        <p className="mt-2 leading-relaxed text-muted">Track each area from your confirmation email. Printing and mailing follow payment and artwork approval. If a postcard misses its deadline, reservations close while we review new dates or cancellation. Other areas continue independently.</p>
        <Link href="/faq" className="content-link inline-flex min-h-11 items-center text-sm">Payment and artwork questions</Link>
      </section>
      <section>
        <h2 className="section-title">Plan your ad</h2>
        <p className="mt-2 leading-relaxed text-muted">Start with your business name, one offer and a way to get in touch. See how your ad fits on the <Link href="/our-postcard" className="content-link">sample postcard</Link> and compare <Link href="/pricing" className="content-link">pricing per area</Link>.</p>
      </section>
    </div>
  </MarketingPage>;
}
