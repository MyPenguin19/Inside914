
import { bookingSizeLabel } from "@/lib/booking/products";
import Link from "next/link";
import { Filters, pageParam } from "@/components/admin/filters";
import { Badge, EmptyState, LoadError, PageHeader, Pagination, RecordLink } from "@/components/admin/ui";
import { DataTable } from "@/components/ui/data-table";
import { requireAdmin } from "@/lib/admin/auth";
import { listEditions, PAGE_SIZE, searchBookings, type BookingFilter } from "@/lib/admin/data";
import { artworkLabel, positionLabel } from "@/lib/admin/labels";
import { formatIssueMonth, formatTimestamp } from "@/lib/format-admin";

// Review status filters. "Awaiting review" = confirmed reservations not yet reviewed.
const FILTERS: [string, string][] = [
  ["pending", "Awaiting review"],
  ["changes_requested", "Changes requested"],
  ["rejected", "Rejected"],
  ["approved", "Content approved"],
  ["all", "All"],
];

export default function ArtworkPage({ searchParams }: PageProps<"/admin/artwork">) {
  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <PageHeader title="Artwork" description="Open an ad to approve its content or request changes. Print readiness is checked separately against the printer’s specifications." />
      <ArtworkQueue searchParams={searchParams} />
    </div>
  );
}

async function ArtworkQueue({ searchParams }: { searchParams: PageProps<"/admin/artwork">["searchParams"] }) {
  const { supabase } = await requireAdmin();
  const sp = await searchParams;
  const filter = FILTERS.find(([f]) => f === sp.filter)?.[0] ?? "pending";
  const campaign = typeof sp.campaign === "string" && /^[0-9a-f-]{36}$/.test(sp.campaign) ? sp.campaign : undefined;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : undefined;
  const page = pageParam(sp.page);

  let data;
  try {
    const [editions, result] = await Promise.all([listEditions(supabase, true), searchBookings(supabase, {
      filter: (filter === "pending" ? "confirmed" : "all") as BookingFilter,
      review: filter === "all" ? undefined : filter,
      editionId: campaign,
      q,
      page,
      extra: "artwork",
    })]);
    data = { ...result, editions: new Map(editions.map((e) => [e.id, e])) };
  } catch (error) {
    console.error(error instanceof Error ? error.message : "admin artwork failed");
    return <LoadError what="artwork" />;
  }

  const href = (p: number) => {
    const s = new URLSearchParams();
    if (filter !== "pending") s.set("filter", filter);
    if (campaign) s.set("campaign", campaign);
    if (q) s.set("q", q);
    if (p > 1) s.set("page", String(p));
    return `/admin/artwork${s.size ? `?${s}` : ""}`;
  };

  return (
    <>
      {campaign && <Link href={`/admin/campaigns/${campaign}?view=artwork`} className="text-sm underline">← Back to this campaign’s artwork</Link>}
      <Filters total={data.total} base="/admin/artwork" filter={filter} filters={FILTERS} q={q} campaign={campaign} campaigns={[...data.editions.values()].map(e => ({id:e.id,label:e.name ?? `${e.zoneName} · ${formatIssueMonth(e.issueMonth)}`}))} />
      {data.rows.length === 0 ? (
        <EmptyState title={filter === "pending" ? "No ads waiting for review." : "No artwork matches these filters."} />
      ) : (
        <>
          <DataTable
            caption="Artwork submissions"
            columns={["Advertiser", "Campaign", "Placement", "Submitted", "Status"]}
            widths={["24%", "25%", "15%", "18%", "18%"]}
            mobileStatus={4}
            rows={data.rows.map((b) => {
              const e = data.editions.get(b.editionId);
              return [
                <RecordLink key="b" href={`/admin/artwork/${b.id}`}>{b.contact?.businessName ?? "Advertiser"}</RecordLink>,
                e ? `${e.zoneName} · ${formatIssueMonth(e.issueMonth)}` : "—",
                <div key="position">{positionLabel(b, data.labels)}<p className="mt-0.5 text-xs text-muted">{bookingSizeLabel(b.size)}</p></div>,
                formatTimestamp(b.artwork?.updatedAt ?? null),
                <Badge key="s" label={artworkLabel(b)} />,
              ];
            })}
          />
          <Pagination page={page} total={data.total} pageSize={PAGE_SIZE} href={href} />
        </>
      )}
    </>
  );
}
