import { Arrow } from "@/components/marketing/advertising-details";
import Link from "next/link";
import { MARKETING_PAGES } from "@/lib/marketing-content";
import { REGIONS } from "@/lib/catalog/regions";
import { MarketingBreadcrumb, MarketingPageSeo } from "@/components/marketing/page-seo";
import { absoluteUrl, marketingMetadata } from "@/lib/seo";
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
        <div className="mx-auto max-w-5xl">
          <MarketingBreadcrumb label="Advertising Areas" />
          <div className="mt-4">{checkout}</div>
          <section className="mt-6 border-t border-line pt-5" aria-labelledby="area-guide-title">
            <h2 id="area-guide-title" className="section-title">Westchester area guides</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">See which communities each area covers.</p>
            <ul className="mt-3 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-4">
              {REGIONS.map(region => <li key={region.slug}><Link href={`/areas/${region.slug}`} className="flex min-h-12 items-center justify-between gap-2 border-b border-line text-sm font-medium hover:text-accent [&_svg]:text-accent">{region.name}<Arrow /></Link></li>)}
            </ul>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
