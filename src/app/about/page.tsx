import Link from "next/link";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { MarketingPageSeo } from "@/components/marketing/page-seo";
import { MARKETING_PAGES } from "@/lib/marketing-content";
import { marketingMetadata, SITE_URL } from "@/lib/seo";

const copy = MARKETING_PAGES["/about"];
export const metadata = marketingMetadata("/about", copy.title, copy.description);

export default function AboutPage() {
  return <MarketingPage path="/about" title="Local businesses. Westchester mailboxes."
    intro="Inside914 brings local businesses together on shared postcards for Westchester County, New York.">
    <MarketingPageSeo path="/about" type="AboutPage" mainEntity={{ "@id": `${SITE_URL}/#organization` }} />
    <div className="mt-5 grid gap-5 md:grid-cols-2 md:gap-10">
      <section aria-labelledby="about-advertising">
        <h2 id="about-advertising" className="section-title">One postcard. Shared advertising.</h2>
        <p className="mt-2 leading-relaxed text-muted">Ten local businesses share each postcard. Choose one of six spots on the front or four on the back and add your own artwork.</p>
        <p className="mt-2 leading-relaxed text-muted">Our advertising areas cover Central, Southern, Northern and Eastern Westchester. Each area runs as a separate campaign, with its own agreed price, availability and mailing details.</p>
        <Link href="/how-it-works" className="content-link mt-1 inline-flex min-h-11 items-center text-sm">Learn how a campaign works</Link>
      </section>
      <section aria-labelledby="about-business">
        <h2 id="about-business" className="section-title">The business behind Inside914.</h2>
        <p className="mt-2 leading-relaxed text-muted">Inside914 is operated by Inside Diagnostics LLC.</p>
        <p className="mt-2 leading-relaxed text-muted">Have a question about an area, artwork or your reservation? Get in touch with us for help planning your campaign.</p>
        <Link href="/contact" className="content-link mt-1 inline-flex min-h-11 items-center text-sm">Contact Inside914</Link>
      </section>
    </div>
  </MarketingPage>;
}
