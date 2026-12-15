import Link from "next/link";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { MarketingPageSeo } from "@/components/marketing/page-seo";
import { MARKETING_PAGES } from "@/lib/marketing-content";
import { marketingMetadata, SITE_URL } from "@/lib/seo";

const copy = MARKETING_PAGES["/about"];
export const metadata = marketingMetadata("/about", copy.title, copy.description);

export default function AboutPage() {
  return <MarketingPage path="/about" title="About Inside914"
    intro="We bring 10 local businesses together on one postcard and mail it to households in Westchester County, New York.">
    <MarketingPageSeo path="/about" type="AboutPage" mainEntity={{ "@id": `${SITE_URL}/#organization` }} />
    <div className="mt-6 grid gap-6 text-pretty leading-relaxed md:mt-8 md:grid-cols-2 md:gap-12">
      <section aria-labelledby="about-advertising" className="flex flex-col items-start">
        <h2 id="about-advertising" className="section-title">How the postcard works</h2>
        <p className="mt-3 text-muted">Choose one of six spots on the front or four on the back and upload your artwork. You’ll be the only business in your category on that postcard.</p>
        <p className="mt-3 mb-2 text-muted">You can reserve without a credit card. We’ll email you an invoice or payment link when all 10 spots fill.</p>
        <Link href="/how-it-works" className="content-link mt-auto inline-flex min-h-11 items-center text-sm">See how to reserve a spot</Link>
      </section>
      <section aria-labelledby="about-business" className="flex flex-col items-start">
        <h2 id="about-business" className="section-title">Where we mail</h2>
        <p className="mt-3 text-muted">We mail in Central, Southern, Northern and Eastern Westchester. You can choose one area or several. Each has its own postcard, price and mailing schedule.</p>
        <p className="mt-3 mb-2 text-muted">Inside Diagnostics LLC operates Inside914. Our team can help you compare areas, prepare your ad or check a reservation.</p>
        <Link href="/contact" className="content-link mt-auto inline-flex min-h-11 items-center text-sm">Contact Inside914</Link>
      </section>
    </div>
  </MarketingPage>;
}
