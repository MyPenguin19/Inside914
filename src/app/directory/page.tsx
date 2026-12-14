import Link from "next/link";
import { connection } from "next/server";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { MarketingPageSeo } from "@/components/marketing/page-seo";
import { DirectoryWebsiteLink } from "@/components/marketing/directory-website-link";
import { Notice } from "@/components/ui/primitives";
import { TextField, SelectField } from "@/components/ui/field";
import { buttonClass } from "@/components/ui/button";
import { Pagination } from "@/components/admin/ui";
import { createPublicClient } from "@/lib/supabase/public";
import { MARKETING_PAGES } from "@/lib/marketing-content";
import { marketingMetadata } from "@/lib/seo";
import { directoryQuery, filterDirectory, safeDirectoryWebsite } from "@/lib/directory";

const meta = MARKETING_PAGES["/directory"];
export const metadata = marketingMetadata("/directory", meta.title, meta.description);

export default async function DirectoryPage({ searchParams }: PageProps<"/directory">) {
  // Read current visibility before rendering the page so its search form,
  // results and footer appear together without caching revoked listings.
  const directory = await Directory({ searchParams });
  return <MarketingPage path="/directory" title="Discover local businesses." intro="Find a Westchester business by name, category or area.">
    {directory}
    <div className="mt-5 border-t border-line pt-4 text-sm leading-relaxed text-muted">
      <p>Directory participation is included at no extra cost for advertisers who opt in. Listings appear after payment and mailing, or with Inside914’s approval even if a postcard does not fill or mail. A listing is not a certification or endorsement of a business’s services.</p>
      <p className="mt-1">Choose the directory option when entering your business details. <Link href="/contact" className="underline underline-offset-4">Contact us</Link> to update or remove a listing.</p>
    </div>
  </MarketingPage>;
}

async function Directory({ searchParams }: { searchParams: PageProps<"/directory">["searchParams"] }) {
  await connection(); // Eligibility must reflect current payment, mailing and visibility.
  const query = directoryQuery(await searchParams);
  const { data, error } = await createPublicClient().rpc("public_directory_entries");
  if (error || !data) return <div className="mt-8"><Notice tone="danger" role="alert">We couldn’t load the directory. Please refresh in a moment.</Notice></div>;
  const categories = [...new Map(data.map(entry => [entry.category_id, entry.category_name])).entries()].sort((a,b) => a[1].localeCompare(b[1]));
  const areas = [...new Set(data.flatMap(entry => entry.areas))].sort();
  const filtered = filterDirectory(data, query);
  const pageSize = 24;
  const page = Math.min(query.page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const entries = filtered.slice((page - 1) * pageSize, page * pageSize);
  const pageHref = (p: number) => `/directory?${new URLSearchParams({ q: query.q, category: query.category, area: query.area, page: String(p) })}`;
  return <>
    <MarketingPageSeo path="/directory" type="CollectionPage" mainEntity={{ "@type": "ItemList", itemListElement: entries.map((entry, i) => ({ "@type": "ListItem", position: (page - 1) * pageSize + i + 1, item: { "@type": "Organization", name: entry.business_name, ...(entry.website && safeDirectoryWebsite(entry.website) ? { url: entry.website } : {}), ...(entry.description ? { description: entry.description } : {}) } })) }} />
    <form key={JSON.stringify([query.q,query.category,query.area])} action="/directory" method="get" role="search" aria-label="Find a local business" className="mt-4 grid grid-cols-2 items-end gap-3 [&>div]:min-w-0 [&>div:first-child]:col-span-2 [&>button]:col-span-2 sm:[&>div:first-child]:col-span-1 sm:[&>button]:col-span-1 lg:grid-cols-[2fr_1fr_1fr_auto]">
      <TextField id="q" label="Search businesses" placeholder="Business name or service" defaultValue={query.q} maxLength={100} />
      <SelectField id="category" label="Category" defaultValue={query.category}><option value="">All categories</option>{categories.map(([id,name]) => <option key={id} value={id}>{name}</option>)}</SelectField>
      <SelectField id="area" label="Advertising area" defaultValue={query.area}><option value="">All areas</option>{areas.map(area => <option key={area}>{area}</option>)}</SelectField>
      <button className={buttonClass("primary")} type="submit">Search</button>
    </form>
    <div className="my-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
      <p>{filtered.length} {filtered.length === 1 ? "business" : "businesses"}{filtered.length > pageSize ? ` · Page ${page}` : ""}</p>
      {(query.q || query.category || query.area) && <Link href="/directory" className="underline underline-offset-4">Clear filters</Link>}
    </div>
    {entries.length ? (
      <ul className="divide-y divide-line border-t border-line">
        {entries.map(entry => (
          <li key={entry.id} className="grid items-center gap-x-6 gap-y-2 pt-4 pb-3 md:grid-cols-[2fr_3fr_auto] md:py-5">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-accent">{entry.category_name}</p>
              <h2 className="section-title mt-1">{entry.business_name}</h2>
            </div>
            <div>
              {entry.description && <p className="max-w-prose text-sm leading-relaxed text-muted">{entry.description}</p>}
              {entry.areas.length > 0 && <p className="mt-1 text-xs leading-relaxed text-muted">Advertised in {entry.areas.join(", ")}</p>}
            </div>
            <DirectoryWebsiteLink businessName={entry.business_name} website={entry.website} />
          </li>
        ))}
      </ul>
    ) : (
      <div className="border-t border-line pt-5">
        <h2 className="section-title">{data.length ? "No businesses match your search." : "Our local business community is growing."}</h2>
        <p className="mt-2 text-sm text-muted">{data.length ? "Try another name, category or advertising area." : "Participating businesses will appear here with their consent after payment and mailing or approval by Inside914."}</p>
      </div>
    )}
    <Pagination page={page} total={filtered.length} pageSize={pageSize} href={pageHref} />
  </>;
}
