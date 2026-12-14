import Link from "next/link";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { MarketingPageSeo } from "@/components/marketing/page-seo";
import { CAMPAIGN_STEPS, MARKETING_PAGES } from "@/lib/marketing-content";
import { marketingMetadata } from "@/lib/seo";

const copy = MARKETING_PAGES["/how-it-works"];
export const metadata = marketingMetadata("/how-it-works", copy.title, copy.description);

export default function HowItWorksPage() {
  return <MarketingPage path="/how-it-works" title="How shared postcard advertising works." intro="Pick the Westchester areas you serve and share the cost of printing and mailing with nine other local businesses.">
    <MarketingPageSeo path="/how-it-works" />
    <ol className="divide-y divide-line">
      {CAMPAIGN_STEPS.map((step, index) => (
        <li key={step.title} className="grid grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1 py-4 md:grid-cols-[auto_16rem_1fr] md:gap-x-4">
          <span aria-hidden="true" className="row-span-2 grid size-7 place-items-center rounded-full bg-accent-soft font-display font-medium text-accent md:row-span-1">{index + 1}</span>
          <h2 className="font-medium leading-7">{step.title}</h2>
          <p className="max-w-prose text-sm leading-relaxed text-muted md:pt-0.5 md:text-base">{step.detail}</p>
        </li>
      ))}
    </ol>
    <div className="grid gap-5 border-t border-line pt-5 md:grid-cols-2 md:gap-10">
      <section>
        <h2 className="section-title">After you reserve</h2>
        <p className="mt-2 leading-relaxed text-muted">Track each area from your confirmation email. If a postcard misses its deadline, reservations close while we review new dates or cancellation. Other areas continue independently.</p>
        <Link href="/faq" className="content-link inline-flex min-h-11 items-center text-sm">Payment and artwork questions</Link>
      </section>
      <section>
        <h2 className="section-title">Plan your ad</h2>
        <p className="mt-2 leading-relaxed text-muted">Start with your business name, one offer and a way to get in touch. See how your ad fits on the <Link href="/our-postcard" className="content-link">sample postcard</Link> and compare <Link href="/pricing" className="content-link">pricing per area</Link>.</p>
      </section>
    </div>
  </MarketingPage>;
}
