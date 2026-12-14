
import Link from "next/link";
import { Filters, pageParam } from "@/components/admin/filters";
import { Badge, EmptyState, LoadError, PageHeader, Pagination, RecordLink } from "@/components/admin/ui";
import { DataTable } from "@/components/ui/data-table";
import { requireAdmin } from "@/lib/admin/auth";
import { listCartZones, listEditions, PAGE_SIZE, searchBookings, type BookingFilter } from "@/lib/admin/data";
import { artworkLabel, paymentLabel, positionLabel, reservationLabel } from "@/lib/admin/labels";
import { formatIssueMonth, formatPhone, formatPrice } from "@/lib/format-admin";

const FILTERS: [BookingFilter, string][] = [
  ["confirmed", "Reserved"],
  ["pending", "Holds"],
  ["ended", "Released"],
  ["all", "All"],
];

export default function AdvertisersPage({ searchParams }: PageProps<"/admin/advertisers">) {
  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <PageHeader title="Advertisers" description="Open a business to review its ad, record a payment or add a note." />
      <Advertisers searchParams={searchParams} />
    </div>
  );
}

async function Advertisers({ searchParams }: { searchParams: PageProps<"/admin/advertisers">["searchParams"] }) {
  const { supabase, now } = await requireAdmin();
  const sp = await searchParams;
  const filter = (FILTERS.find(([f]) => f === sp.filter)?.[0] ?? "confirmed") as BookingFilter;
  const q = typeof sp.q === "string" ? sp.q.slice(0, 80) : undefined;
  const page = pageParam(sp.page);
  const campaign = typeof sp.campaign === "string" && /^[0-9a-f-]{36}$/.test(sp.campaign) ? sp.campaign : undefined;

  let data;
  try {
    const [result, editions] = await Promise.all([searchBookings(supabase, { filter, q, page, editionId: campaign }), listEditions(supabase, true)]);
    const cartZones = await listCartZones(supabase, [...new Set(result.rows.flatMap(b => b.cartId ? [b.cartId] : []))]);
    data = { cartZones, ...result, editions: new Map(editions.map((e) => [e.id, e])) };
  } catch (error) {
    console.error(error instanceof Error ? error.message : "admin advertisers failed");
    return <LoadError what="advertisers" />;
  }

  const href = (p: number) => {
    const s = new URLSearchParams();
    if (filter !== "confirmed") s.set("filter", filter);
    if (q) s.set("q", q);
    if (campaign) s.set("campaign", campaign);
    if (p > 1) s.set("page", String(p));
    return `/admin/advertisers${s.size ? `?${s}` : ""}`;
  };

  return (
    <>
      {campaign && <Link href={`/admin/campaigns/${campaign}?view=advertisers`} className="text-sm underline">← Back to this campaign’s advertisers</Link>}
      <Filters total={data.total} base="/admin/advertisers" filter={filter} filters={FILTERS} q={q} campaign={campaign} campaigns={[...data.editions.values()].map(e => ({id:e.id,label:e.name ?? `${e.zoneName} · ${formatIssueMonth(e.issueMonth)}`}))} />
      {data.rows.length === 0 ? (
        <EmptyState title={q ? `No advertisers match “${q}”.` : "No advertisers here yet."}>
          {filter === "confirmed" && !q && "Confirmed reservations appear here once customers complete checkout."}
        </EmptyState>
      ) : (
        <>
          <DataTable
            caption="Advertisers"
            columns={["Business & contact", "Campaign & space", "Reservation", "Artwork", "Payment"]}
            widths={["27%", "23%", "14%", "17%", "19%"]}
            mobileStatus={2}
            rows={data.rows.map((b) => {
              const e = data.editions.get(b.editionId);
              return [
                <div key="b">
                  <RecordLink href={`/admin/advertisers/${b.id}`}>{b.contact?.businessName ?? "No business details yet"}</RecordLink>
                  {b.contact && <div className="mt-0.5 text-xs leading-relaxed text-muted">
                    <p>{b.contact.contactName} · <span className="inline-block">{formatPhone(b.contact.phone)}</span></p>
                    <p>{b.contact.email}</p>
                  </div>}
                </div>,
                <div key="campaign" className="flex flex-wrap items-baseline gap-x-2 gap-y-1 md:block">
                  {e ? <Link href={`/admin/campaigns/${e.id}?view=advertisers`} className="underline-offset-4 hover:text-accent hover:underline">
                    {e.name ?? `${e.zoneName} · ${formatIssueMonth(e.issueMonth)}`}
                  </Link> : "—"}
                  <p className="text-xs text-muted md:mt-1">{positionLabel(b, data.labels)}</p>
                  {b.cartId && <p className="text-xs text-muted md:mt-0.5">Selected areas · {data.cartZones.get(b.cartId)?.join(", ") ?? e?.zoneName ?? "—"}</p>}
                </div>,
                <Badge key="r" label={reservationLabel(b, now)} />,
                <Badge key="a" label={artworkLabel(b)} />,
                <div key="p" className="flex flex-wrap items-center gap-x-2 gap-y-1"><Badge label={paymentLabel(b)} /><p className="font-medium">{formatPrice(b.priceCents)}{b.pricingMode === "test" ? " (test)" : ""}</p></div>,
              ];
            })}
          />
          <Pagination page={page} total={data.total} pageSize={PAGE_SIZE} href={href} />
        </>
      )}
    </>
  );
}
