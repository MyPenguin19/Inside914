import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { MarketingPageSeo } from "@/components/marketing/page-seo";
import { Card, Notice } from "@/components/ui/primitives";
import { TextField, SelectField } from "@/components/ui/field";
import { buttonClass } from "@/components/ui/button";
import { Pagination } from "@/components/admin/ui";
import { createPublicClient } from "@/lib/supabase/public";
import { MARKETING_PAGES } from "@/lib/marketing-content";
import { marketingMetadata } from "@/lib/seo";
import { directoryQuery, filterDirectory, safeDirectoryWebsite } from "@/lib/directory";

const meta = MARKETING_PAGES["/directory"];
export const metadata = marketingMetadata("/directory", meta.title, meta.description);

export default function DirectoryPage({ searchParams }: PageProps<"/directory">) {
  return <MarketingPage path="/directory" title="Discover local businesses." intro="Meet businesses that have advertised on an Inside914 postcard mailed in Westchester County.">
    <Suspense fallback={<p role="status" className="py-10 text-muted">Loading local businesses…</p>}>
      <Directory searchParams={searchParams} />
    </Suspense>
    <div className="mt-10 border-t border-line pt-6 text-sm leading-relaxed text-muted">
      <p>Directory participation is included at no extra cost for advertisers who opt in. Listings appear after payment is recorded and the postcard is mailed. Links are sponsored advertising links. A listing is not a certification or endorsement of a business’s services.</p>
      <p className="mt-3">Advertising with us? Choose the directory option when entering your business details. <Link href="/contact" className="underline underline-offset-4">Contact us</Link> to update or remove a listing.</p>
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
    <form action="/directory" method="get" role="search" aria-label="Find a local business" className="mt-8 grid items-end gap-4 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
      <TextField id="q" label="Search businesses" placeholder="Business name or service" defaultValue={query.q} maxLength={100} />
      <SelectField id="category" label="Category" defaultValue={query.category}><option value="">All categories</option>{categories.map(([id,name]) => <option key={id} value={id}>{name}</option>)}</SelectField>
      <SelectField id="area" label="Advertising area" defaultValue={query.area}><option value="">All areas</option>{areas.map(area => <option key={area}>{area}</option>)}</SelectField>
      <button className={buttonClass("primary")} type="submit">Search</button>
    </form>
    <div className="my-6 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
      <p>{filtered.length} {filtered.length === 1 ? "business" : "businesses"}{filtered.length > pageSize ? ` · Page ${page}` : ""}</p>
      {(query.q || query.category || query.area) && <Link href="/directory" className="underline underline-offset-4">Clear filters</Link>}
    </div>
    {entries.length ? <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{entries.map(entry => <li key={entry.id}>
      <Card className="flex h-full flex-col items-start">
        <p className="text-xs font-medium uppercase tracking-wider text-accent">{entry.category_name}</p>
        <h2 className="mt-3 break-words font-display text-2xl font-medium">{entry.business_name}</h2>
        {entry.description && <p className="mt-3 break-words text-sm leading-relaxed text-muted">{entry.description}</p>}
        <p className="mt-4 text-xs leading-relaxed text-muted">Advertised in {entry.areas.join(", ")}</p>
        {entry.website && safeDirectoryWebsite(entry.website) && <a href={entry.website} rel="sponsored noopener" target="_blank" className="mt-5 inline-flex min-h-11 items-center font-medium underline underline-offset-4" aria-label={`Visit ${entry.business_name} website (opens in a new tab)`}>Visit website <span aria-hidden="true" className="ml-2">↗</span></a>}
      </Card>
    </li>)}</ul> : <Card className="py-10 text-center"><h2 className="font-display text-2xl font-medium">{data.length ? "No businesses match your search." : "Our local business community is growing."}</h2><p className="mt-3 text-sm text-muted">{data.length ? "Try another name, category or advertising area." : "Opted-in advertisers will appear here after their payment is recorded and their postcard is mailed."}</p></Card>}
    <Pagination page={page} total={filtered.length} pageSize={pageSize} href={pageHref} />
  </>;
}
