import { ButtonLink } from "@/components/ui/button";
import { Arrow } from "./advertising-details";
import Link from "next/link";
import { REGIONS } from "@/lib/catalog/regions";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AREA_GUIDE } from "@/components/booking/westchester-map-data";
import { ADVERTISED_BACK_PRICE_LABEL, ADVERTISED_PRICE_LABEL } from "@/lib/marketing-content";
import { REGION_CONTENT } from "@/lib/seo-regions";
import { regionStructuredData } from "@/lib/structured-data";
import { PUBLIC_CHECKOUT_RELEASED, CHECKOUT_CLOSED_MESSAGE } from "@/lib/checkout/release";

// Four explicit routes share this server-only presentation. Unknown paths are real 404s,
// rather than streaming a dynamic segment's not-found UI after a 200 response.
export function AreaLandingPage({ region }: { region: (typeof REGIONS)[number] }) {
  const copy = REGION_CONTENT[region.slug];
  const guide = AREA_GUIDE[region.slug];
  const schema = regionStructuredData(region.slug, copy.title, copy.description);
  return <>
    <SiteHeader />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <main id="main-content" tabIndex={-1} className="page-width public-page flex-1">
      <nav aria-label="Breadcrumb" className="text-sm text-muted">
        <ol className="flex flex-wrap gap-x-2 gap-y-1">
          <li><Link className="underline underline-offset-4 hover:text-foreground" href="/">Home</Link></li>
          <li><span aria-hidden="true">/ </span><Link className="underline underline-offset-4 hover:text-foreground" href="/areas">Advertising areas</Link></li>
          <li aria-current="page"><span aria-hidden="true">/ </span>{region.name}</li>
        </ol>
      </nav>
      <article className="mt-6 text-pretty leading-relaxed md:mt-8">
        <h1 className="public-title">{region.name}</h1>
        <p className="mt-3 max-w-3xl text-muted">{copy.intro}</p>
        <div className="mt-6 grid gap-6 border-y border-line py-6 md:mt-8 md:grid-cols-2 md:gap-12 md:py-8">
          <section>
            <h2 className="section-title">Towns and cities</h2>
            <ul className="mt-2 mb-4 grid grid-cols-2 gap-x-4 text-sm sm:text-base">
              {guide.municipalities.map(town => <li key={town.id} className="border-b border-line py-2">{town.name}</li>)}
            </ul>
            <p className="text-sm leading-relaxed text-muted">This proposed area uses <a className="content-link" href="https://nysgeohub.ny.gov/arcgis/rest/services/Boundaries/NYS_Civil_Boundaries/MapServer/6">New York State municipal boundaries</a>. Postal routes may differ. We can’t guarantee delivery to every address.</p>
          </section>
          <section>
            <h2 className="section-title">{copy.heading}</h2>
            <p className="mt-3 text-muted">{copy.audience}</p>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-muted marker:text-accent">
              {copy.tips.map(tip => <li key={tip}>{tip}</li>)}
            </ul>
          </section>
        </div>
        <section className="grid items-center gap-5 py-6 md:grid-cols-[1fr_auto] md:gap-12 md:py-8">
          <div>
            <h2 className="section-title">Reserve a spot</h2>
            <p className="mt-3 max-w-3xl text-muted">A <Link className="content-link" href="/our-postcard">shared postcard</Link> has room for one business per category. <Link className="content-link" href="/pricing">Prices per area</Link> include printing and postage. A front spot costs {ADVERTISED_PRICE_LABEL} and a smaller back spot costs {ADVERTISED_BACK_PRICE_LABEL}.</p>
            <p className="mt-3 max-w-3xl text-muted">You don’t need a credit card to reserve. We’ll email a payment link when all 10 spots fill.</p>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">We confirm the routes, household count, mailing date and print specifications for each postcard.</p>
            {!PUBLIC_CHECKOUT_RELEASED && <p className="mt-3 font-medium">{CHECKOUT_CLOSED_MESSAGE}</p>}
          </div>
          <div className="flex flex-col items-stretch gap-x-5 gap-y-1 sm:flex-row sm:items-center md:flex-col">
            <ButtonLink href="/areas">Check availability</ButtonLink>
            <Link className="content-link inline-flex min-h-11 items-center justify-center text-sm" href="/how-it-works">How shared mail works</Link>
          </div>
        </section>
        <nav aria-label="Other Westchester advertising areas" className="flex flex-col items-start gap-x-6 border-t border-line pt-5 text-sm sm:flex-row sm:flex-wrap sm:items-center">
          <h2 className="mb-1 font-semibold sm:mb-0">Other areas</h2>
          {REGIONS.filter(item => item.slug !== region.slug).map(item => (
            <Link key={item.slug} href={`/areas/${item.slug}`} className="inline-flex min-h-11 items-center gap-2 text-accent hover:underline">{item.name}<Arrow /></Link>
          ))}
        </nav>
      </article>
    </main>
    <SiteFooter />
  </>;
}
