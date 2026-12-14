import { Arrow } from "@/components/marketing/advertising-details";
import Link from "next/link";
import { MARKETING_PAGES } from "@/lib/marketing-content";
import { REGIONS } from "@/lib/catalog/regions";
import { MarketingBreadcrumb, MarketingPageSeo } from "@/components/marketing/page-seo";
import { absoluteUrl, marketingMetadata } from "@/lib/seo";
import { PUBLIC_CHECKOUT_RELEASED, CHECKOUT_CLOSED_MESSAGE } from "@/lib/checkout/release";
import { CategoryCheckout } from "@/components/booking/category-checkout";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

const copy = MARKETING_PAGES["/areas"];
export const metadata = marketingMetadata("/areas", copy.title, copy.description);

// LIVE areas: campaigns and open-space counts come from Supabase (anon, RLS: published editions only).
export default async function AreasPage() {
  // Keep the current page visible during navigation, then reveal the complete
  // chooser with fresh prices/inventory instead of swapping a loading map.
  const checkout = await CategoryCheckout({});
  return (
    <>
      <SiteHeader />
      <MarketingPageSeo path="/areas" type="CollectionPage" mainEntity={{
        "@type": "ItemList", name: "Westchester advertising area guides",
        itemListElement: REGIONS.map((region, index) => ({ "@type": "ListItem", position: index + 1, name: region.name, url: absoluteUrl(`/areas/${region.slug}`) })),
      }} />
      <main id="main-content" tabIndex={-1} className="page-width public-page flex-1">
        <MarketingBreadcrumb label="Advertising Areas" />
        <div>
          <h1 className="public-title">Choose your areas.</h1>
          <p className="mt-2 max-w-2xl text-muted">
            Prices are per area. Reserve for $0 today.
          </p>
          {!PUBLIC_CHECKOUT_RELEASED && <p className="mt-3 max-w-2xl text-sm text-muted">{CHECKOUT_CLOSED_MESSAGE}</p>}
        </div>
        <div className="mt-4">{checkout}</div>
        <section className="mt-6 border-t border-line pt-5" aria-labelledby="area-guide-title">
          <h2 id="area-guide-title" className="section-title">Westchester area guides</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">Compare proposed communities with the places your business serves. Final mailing routes and household quantities are confirmed for each campaign.</p>
          <ul className="mt-3 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-4">
            {REGIONS.map(region => <li key={region.slug}><Link href={`/areas/${region.slug}`} className="flex min-h-12 items-center justify-between gap-2 border-b border-line text-sm font-medium hover:text-accent [&_svg]:text-accent">{region.name}<Arrow /></Link></li>)}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
