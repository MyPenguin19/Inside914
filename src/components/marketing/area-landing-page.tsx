import { ButtonLink } from "@/components/ui/button";
import { Arrow } from "./advertising-details";
import Link from "next/link";
import { REGIONS } from "@/lib/catalog/regions";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { AREA_GUIDE } from "@/components/booking/westchester-map-data";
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
        <ol className="flex flex-wrap gap-2">
          <li><Link className="underline hover:text-foreground" href="/">Home</Link></li>
          <li><span aria-hidden="true">/ </span><Link className="underline hover:text-foreground" href="/areas">Advertising areas</Link></li>
          <li aria-current="page"><span aria-hidden="true">/ </span>{region.name}</li>
        </ol>
      </nav>
      <article className="mt-3">
        <h1 className="public-title">{copy.title}</h1>
        <p className="mt-2 max-w-3xl text-pretty leading-relaxed text-muted">{copy.intro}</p>
        <div className="mt-5 grid gap-6 border-y border-line py-5 md:grid-cols-2 md:gap-10">
          <section>
            <h2 className="section-title">Proposed communities</h2>
            <p className="mt-2 leading-relaxed text-muted">{guide.description}</p>
            <ul className="my-3 grid grid-cols-2 gap-x-4 text-sm">
              {guide.municipalities.map(town => <li key={town.id} className="border-b border-line py-2">{town.name}</li>)}
            </ul>
            <p className="text-sm leading-relaxed text-muted">Names follow the <a className="content-link" href="https://nysgeohub.ny.gov/arcgis/rest/services/Boundaries/NYS_Civil_Boundaries/MapServer/6">New York State civil boundaries</a>. Inside914 proposes these groupings for planning. Actual postal routes can differ.</p>
          </section>
          <section>
            <h2 className="section-title">{copy.heading}</h2>
            <p className="mt-2 leading-relaxed text-muted">{copy.audience}</p>
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed text-muted marker:text-accent">
              {copy.tips.map(tip => <li key={tip}>{tip}</li>)}
            </ul>
          </section>
        </div>
        <section className="grid items-center gap-4 py-5 md:grid-cols-[1fr_auto] md:gap-10">
          <div>
            <h2 className="section-title">Join a shared postcard</h2>
            <p className="mt-2 max-w-3xl leading-relaxed text-muted">Choose a spot and upload your ad. Each postcard accepts one business per category. Reserve without a card. We email a payment link when all 10 spots fill.</p>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">We confirm routes, household counts, mailing dates and print specifications for each campaign. Delivery to every address in the area is not guaranteed.</p>
            {!PUBLIC_CHECKOUT_RELEASED && <p className="mt-3 font-medium">{CHECKOUT_CLOSED_MESSAGE}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-x-4 md:flex-col">
            <ButtonLink href="/areas">Explore all advertising areas</ButtonLink>
            <Link className="content-link inline-flex min-h-11 items-center text-sm" href="/how-it-works">How shared mail works</Link>
          </div>
        </section>
        <nav aria-label="Other Westchester advertising areas" className="flex flex-wrap items-center gap-x-6 border-t border-line pt-3 text-sm">
          <h2 className="w-full font-medium sm:w-auto">Other areas</h2>
          {REGIONS.filter(item => item.slug !== region.slug).map(item => (
            <Link key={item.slug} href={`/areas/${item.slug}`} className="inline-flex min-h-11 items-center gap-2 text-accent hover:underline">{item.name}<Arrow /></Link>
          ))}
        </nav>
      </article>
    </main>
    <SiteFooter />
  </>;
}
