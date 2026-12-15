import Link from "next/link";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { MarketingPageSeo } from "@/components/marketing/page-seo";
import { postcardItalic } from "@/components/marketing/postcard-font";
import { PostcardIllustration } from "@/components/marketing/postcard-illustration";
import { ADVERTISED_FRONT_DIMENSIONS, ADVERTISED_BACK_DIMENSIONS, ADVERTISED_PRICE_LABEL, ADVERTISED_BACK_PRICE_LABEL, MARKETING_PAGES } from "@/lib/marketing-content";
import { marketingMetadata } from "@/lib/seo";

const copy = MARKETING_PAGES["/our-postcard"];
export const metadata = marketingMetadata("/our-postcard", copy.title, copy.description);

export default function OurPostcardPage() {
  return <MarketingPage path="/our-postcard" title="One postcard. Ten local businesses." intro="Flip the sample to compare ad sizes and see where your business could appear.">
    <MarketingPageSeo path="/our-postcard" />
    <div className={`edition-columns sample-details ${postcardItalic.variable}`}>
      <PostcardIllustration />
      <div className="divide-y divide-line">
        <section className="pb-4">
          <h2 className="section-title">Six spaces on the front</h2>
          <p className="mt-1 font-medium text-accent">{ADVERTISED_FRONT_DIMENSIONS} · {ADVERTISED_PRICE_LABEL} per area</p>
          <p className="mt-2 text-muted">Two rows of square ads give each business equal space for its offer and contact details.</p>
        </section>
        <section className="py-4">
          <h2 className="section-title">Four spaces on the back</h2>
          <p className="mt-1 font-medium text-accent">{ADVERTISED_BACK_DIMENSIONS} · {ADVERTISED_BACK_PRICE_LABEL} per area</p>
          <p className="mt-2 text-muted">These smaller rectangular ads sit beside the Inside914 panel and the space reserved for the address and postage.</p>
        </section>
        <section className="pt-4">
          <h2 className="section-title">Artwork tips</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted marker:text-accent">
            <li>Lead with your business name and one service or offer.</li>
            <li>Add a phone number, website or location.</li>
            <li>Preview the crop and check spelling, terms and contact details.</li>
          </ul>
          <p className="mt-3 text-sm leading-relaxed text-muted">We confirm print requirements for each campaign. <Link href="/contact" className="content-link">Ask about artwork</Link> or <Link href="/how-it-works" className="content-link">review the reservation steps</Link>.</p>
        </section>
      </div>
    </div>
  </MarketingPage>;
}
