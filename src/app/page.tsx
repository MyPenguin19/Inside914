import Link from "next/link";
import { MarketingPageSeo } from "@/components/marketing/page-seo";
import { Arrow, CampaignSteps, PriceComparison } from "@/components/marketing/advertising-details";
import { postcardItalic } from "@/components/marketing/postcard-font";
import { PostcardIllustration } from "@/components/marketing/postcard-illustration";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ButtonLink } from "@/components/ui/button";
import { CHECKOUT_CLOSED_MESSAGE, PUBLIC_CHECKOUT_RELEASED } from "@/lib/checkout/release";
import { HOME_INTRO, MARKETING_PAGES } from "@/lib/marketing-content";
import { postcardService } from "@/lib/structured-data";
import { marketingMetadata } from "@/lib/seo";

const copy = MARKETING_PAGES["/"];
export const metadata = marketingMetadata("/", copy.title, copy.description);

export default function Home() {
  return (
    <>
      <SiteHeader />
      <MarketingPageSeo path="/" mainEntity={{ "@id": postcardService["@id"] }} entities={[postcardService]} />
      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 break-words">
        <section className={`page-width edition-hero ${postcardItalic.variable}`} aria-labelledby="home-title">
          <div>
            <p className="edition-label">
              <svg width="32" height="18" viewBox="0 0 32 18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M10 2h21v14H10z M10 2l10.5 8L31 2 M3 5h5 M0 9h8 M4 13h4" />
              </svg>
              Shared postcard advertising
            </p>
            <h1 id="home-title">
              Your Business.<br />
              <em>Westchester</em> Mailboxes.
            </h1>
            <p className="edition-intro">{HOME_INTRO}</p>
            <div className="edition-actions">
              <ButtonLink href="/areas" className="edition-cta">
                <span>Explore <span className="hidden min-[928px]:inline">Advertising </span>Areas</span>
                <Arrow />
              </ButtonLink>
              <a href="#how-it-works" className="edition-link">How it works <Arrow down /></a>
            </div>
            <p className="edition-note">$0 to reserve · No credit card required</p>
            {!PUBLIC_CHECKOUT_RELEASED && <p className="edition-note">{CHECKOUT_CLOSED_MESSAGE}</p>}
          </div>
          <PostcardIllustration />
        </section>

        <section id="pricing" aria-labelledby="pricing-title" className="rate-band">
          <div className="page-width rate-layout">
            <div>
              <h2 id="pricing-title" className="edition-heading">Pricing per area</h2>
              <p>Each postcard has 10 advertising spaces. Printing and postage are included.</p>
              <div className="flex flex-wrap gap-x-5">
                <Link href="/pricing" className="edition-link">Pricing details <Arrow /></Link>
                <Link href="/our-postcard" className="edition-link">Artwork tips <Arrow /></Link>
              </div>
            </div>
            <PriceComparison />
          </div>
        </section>

        <section id="how-it-works" aria-labelledby="how-title" className="rate-band">
          <div className="page-width rate-layout process-layout">
            <div>
              <h2 id="how-title" className="edition-heading">How it works</h2>
              <p>Reserve without a credit card. We’ll email a payment link when all 10 spots fill.</p>
              <Link href="/how-it-works" className="edition-link">Full process <Arrow /></Link>
            </div>
            <CampaignSteps />
          </div>
        </section>
      </main>
      <SiteFooter home />
    </>
  );
}
