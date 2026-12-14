import Link from "next/link";
import { AdminIcon } from "./icon";

// GET-form search plus filter chips; state lives in the URL so results are shareable and server-rendered.
export function Filters({
  base,
  filter,
  filters,
  q,
  campaign,
  campaigns,
  total,
  searchLabel = "Search business, contact or email",
}: {
  base: string;
  filter: string;
  filters: [string, string][];
  q?: string;
  campaign?: string;
  campaigns?: { id: string; label: string }[];
  total?: number;
  searchLabel?: string;
}) {
  // Next.js retains previously visited pages. Keep their labels and inputs unique
  // so an old page cannot label (or receive focus for) another page's fields.
  const fieldPrefix = base.replace(/[^a-zA-Z0-9_-]/g, "-");
  const href = (f: string, query = q) => {
    const p = new URLSearchParams();
    p.set("filter", f);
    if (query) p.set("q", query);
    if (campaign) p.set("campaign", campaign);
    const s = p.toString();
    return s ? `${base}?${s}` : base;
  };
  return (
    <div className="rounded-2xl border border-line bg-surface">
      <form key={`${filter}:${campaign}:${q}`} action={base} className="flex flex-wrap items-center gap-2 p-3 sm:gap-3 sm:p-4" role="search">
        <input type="hidden" name="filter" value={filter} />
        <div className="relative min-w-0 basis-full sm:flex-1 sm:basis-52">
          <label htmlFor={`${fieldPrefix}-q`} className="sr-only">{searchLabel}</label>
          <AdminIcon name="search" className="pointer-events-none absolute top-3 left-3 size-5 text-muted" />
          <input id={`${fieldPrefix}-q`} name="q" defaultValue={q} placeholder={searchLabel}
            className="min-h-11 w-full min-w-0 rounded-lg border border-line-strong bg-surface py-2 pr-2 pl-10 text-sm placeholder:text-muted" />
        </div>
        {campaigns && <div className="min-w-0 flex-1 sm:max-w-64 sm:basis-36">
          <label htmlFor={`${fieldPrefix}-campaign`} className="sr-only">Campaign</label>
          <select id={`${fieldPrefix}-campaign`} name="campaign" defaultValue={campaign ?? ""}
            className="min-h-11 w-full min-w-0 truncate rounded-lg border border-line-strong bg-surface px-2 py-2 text-sm">
            <option value="">All campaigns</option>
            {campaigns.map(e => <option key={e.id} value={e.id}>{e.label}</option>)}
          </select>
        </div>}
        <button type="submit" className="min-h-11 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-foreground">
          Show results
        </button>
        {q && <Link href={href(filter, "")} className="px-2 py-3 text-sm text-accent underline">Clear search</Link>}
      </form>
      <div className="flex flex-wrap items-center justify-between gap-x-3 border-t border-line px-2 py-1.5 sm:px-3">
        <nav aria-label="Filter" className="admin-tabs">
          {filters.map(([value, label]) => (
            <Link key={value} href={href(value)} aria-current={filter === value ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
        {total !== undefined && <p className="px-2 py-1 text-xs text-muted">{total} {total === 1 ? "result" : "results"}</p>}
      </div>
    </div>
  );
}

export const pageParam = (raw: unknown) => {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 && n < 10_000 ? n : 1;
};
