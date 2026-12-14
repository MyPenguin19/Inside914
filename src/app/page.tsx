import Link from "next/link";
import { MarketingPageSeo } from "@/components/marketing/page-seo";
import { Arrow, FaqItem, PriceComparison } from "@/components/marketing/advertising-details";
import { PostcardIllustration } from "@/components/marketing/postcard-illustration";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { ButtonLink } from "@/components/ui/button";
import { Eyebrow } from "@/components/ui/primitives";
import { REGIONS } from "@/lib/catalog/regions";
import { CHECKOUT_CLOSED_MESSAGE, PUBLIC_CHECKOUT_RELEASED } from "@/lib/checkout/release";
import {
  CAMPAIGN_STEPS,
  HOME_FAQ,
  HOME_INTRO,
  MARKETING_PAGES,
} from "@/lib/marketing-content";
import { marketingMetadata } from "@/lib/seo";

const copy = MARKETING_PAGES["/"];
export const metadata = marketingMetadata("/", copy.title, copy.description);

const heading = "font-display text-[1.65rem] font-medium leading-tight tracking-tight sm:text-3xl";
const textLink = "inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-accent underline-offset-4 hover:underline";
export default function Home() {
  return (
    <>
      <SiteHeader />
      <MarketingPageSeo path="/" />
      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 break-words">
        <section className="page-width grid items-center gap-6 overflow-x-clip py-6 sm:py-8 md:grid-cols-[1.1fr_1fr] md:gap-8 lg:gap-14 lg:py-10">
          <div className="min-w-0">
            <Eyebrow>Shared postcard advertising</Eyebrow>
            <h1 className="mt-3 text-balance font-display text-[clamp(2.25rem,10vw,3rem)] font-medium leading-[1.04] tracking-tight md:text-[clamp(2.5rem,4.7vw,3.5rem)]">
              Your Business.
              <br />
              Westchester Mailboxes.
            </h1>
            <p className="mt-4 max-w-md text-pretty leading-relaxed text-muted lg:text-lg">{HOME_INTRO}</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 lg:gap-x-6">
              <ButtonLink href="/areas">
                <span>Explore <span className="hidden sm:inline">Advertising </span>Areas</span>
              </ButtonLink>
              <a href="#how-it-works" className={textLink}>How it works <Arrow down /></a>
            </div>
            <p className="mt-2 text-sm text-muted">$0 to reserve · No credit card required</p>
            {!PUBLIC_CHECKOUT_RELEASED && <p className="mt-3 max-w-xl text-sm text-muted">{CHECKOUT_CLOSED_MESSAGE}</p>}
          </div>
          <PostcardIllustration />
        </section>

        <div className="page-width">
          <section id="how-it-works" aria-labelledby="how-title" className="section-y border-t border-line">
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <h2 id="how-title" className={heading}>How it works</h2>
              <Link href="/how-it-works" className={textLink}>Full process <Arrow /></Link>
            </div>
            <ol className="mt-4 grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
              {CAMPAIGN_STEPS.map((step, i) => (
                <li key={step.title} className="grid grid-cols-[auto_1fr] items-start gap-x-3 gap-y-1">
                  <span aria-hidden="true" className="row-span-2 grid size-7 place-items-center rounded-full bg-accent-soft font-display font-medium text-accent">
                    {i + 1}
                  </span>
                  <h3 className="font-medium leading-7">{step.shortTitle}</h3>
                  <p className="text-pretty text-sm leading-relaxed text-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <section id="pricing" aria-labelledby="pricing-title" className="border-y border-line bg-background-soft">
          <div className="page-width section-y grid items-center gap-4 md:grid-cols-[2fr_3fr] lg:gap-12">
            <div>
              <h2 id="pricing-title" className={heading}>Pricing per area</h2>
              <p className="mt-2 max-w-sm text-pretty text-sm leading-relaxed text-muted">Choose one of 10 advertising spaces per postcard. Printing and postage are included.</p>
              <div className="mt-1 flex flex-wrap gap-x-5">
                <Link href="/pricing" className={textLink}>Pricing details <Arrow /></Link>
                <Link href="/our-postcard" className={textLink}>Artwork tips <Arrow /></Link>
              </div>
            </div>
            <PriceComparison />
          </div>
        </section>

        <div className="page-width section-y grid items-start gap-5 md:grid-cols-[2fr_3fr] md:gap-10 lg:gap-12">
          <nav aria-label="Regional advertising">
            <h2 id="area-links-title" className={heading}>Advertising areas</h2>
            <ul className="mt-4 divide-y divide-line border-y border-line">
              {REGIONS.map(area => (
                <li key={area.slug}>
                  <Link href={`/areas/${area.slug}`} className="flex min-h-12 items-center justify-between gap-3 py-2 font-medium hover:text-accent [&_svg]:text-accent">
                    {area.name}
                    <Arrow />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-5"><ButtonLink href="/areas">Explore Advertising Areas</ButtonLink></div>
          </nav>

          <section id="faq" aria-labelledby="faq-title">
            <h2 id="faq-title" className={heading}>Common questions</h2>
            <div className="mt-4 divide-y divide-line border-y border-line">
              {HOME_FAQ.map(({ q, a }) => (
                <FaqItem key={q} q={q} a={a} />
              ))}
            </div>
            <Link href="/faq" className={`mt-2 md:mt-5 ${textLink}`}>All questions <Arrow /></Link>
          </section>
        </div>
      </main>
      <SiteFooter home />
    </>
  );
}
