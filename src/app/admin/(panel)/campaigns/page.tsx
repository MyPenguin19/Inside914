import { AdminIcon } from "@/components/admin/icon";
import { isConfirmed } from "@/lib/admin/metrics";
import Link from "next/link";
import { CampaignBadge, EmptyState, LoadError, PageHeader } from "@/components/admin/ui";
import { DataTable } from "@/components/ui/data-table";
import { ButtonLink } from "@/components/ui/button";
import { Notice } from "@/components/ui/primitives";
import { requireAdmin } from "@/lib/admin/auth";
import { listCampaignSummaries } from "@/lib/admin/data";
import { campaignStats, deadlineMissed } from "@/lib/admin/metrics";
import { formatDay, formatIssueMonth, formatPrice } from "@/lib/format";

const STATUSES = ["active", "draft", "finished", "archived"] as const;

export default function CampaignsPage({ searchParams }: PageProps<"/admin/campaigns">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Campaigns" description="Open a campaign to manage its advertisers, artwork and mailing.">
        <ButtonLink href="/admin/zones" variant="secondary">Manage areas</ButtonLink>
        <ButtonLink href="/admin/campaigns/new"><AdminIcon name="plus" />New campaign</ButtonLink>
      </PageHeader>
      <Campaigns searchParams={searchParams} />
    </div>
  );
}

async function Campaigns({ searchParams }: { searchParams: PageProps<"/admin/campaigns">["searchParams"] }) {
  const { supabase, now } = await requireAdmin();
  const { status: raw } = await searchParams;
  const status = STATUSES.includes(raw as (typeof STATUSES)[number]) ? (raw as (typeof STATUSES)[number]) : "active";

  let rows;
  try {
    const summaries = await listCampaignSummaries(supabase, status === "active" ? "current" : status);
    rows = summaries.map(({ edition, slots, bookings }) => ({ edition, stats: campaignStats(edition, slots, bookings, now), approved: bookings.filter(b => isConfirmed(b) && b.artworkReview === "approved").length }));
  } catch (error) {
    console.error(error instanceof Error ? error.message : "admin campaigns failed");
    return <LoadError what="campaigns" />;
  }

  return (
    <>
      {rows.filter(r=>deadlineMissed(r.edition,r.stats,now)).map(({edition:e,stats})=><Notice key={e.id} tone="warning" role="note">
        <strong>Campaign needs action: {e.name??e.zoneName}</strong>
        <p>{e.zoneName} · Deadline {formatDay(e.artworkDeadline)} · {stats.reservedUnits}/{stats.sellableUnits} filled · {stats.sellableUnits-stats.reservedUnits} missing.</p>
        <p>Confirmed reservations and their agreed amounts are unchanged. No automatic cancellation or charge.</p>
        <Link className="underline" href={`/admin/campaigns/${e.id}#status-title`}>Review amounts, extend deadline or cancel campaign</Link>
      </Notice>)}
      <nav aria-label="Filter by status" className="admin-tabs">
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={s === "active" ? "/admin/campaigns" : `/admin/campaigns?status=${s}`}
            aria-current={status === s ? "page" : undefined}
          >
            {s === "active" ? "Current" : s === "draft" ? "Drafts" : s === "finished" ? "Finished" : "Archived"}
          </Link>
        ))}
      </nav>
      {rows.length === 0 ? (
        <EmptyState title="No campaigns match this filter." />
      ) : (
        <DataTable
          caption="Campaigns"
          columns={["Campaign & area", "Status", "Reserved", "Artwork", "Action"]}
          mobileStatus={1}
          widths={["32%", "20%", "13%", "16%", "19%"]}
          rows={rows.map(({ edition: e, stats, approved }) => [
            <Link key="n" href={`/admin/campaigns/${e.id}`} className="block font-semibold text-accent underline-offset-4 hover:underline">
              {e.name ?? e.zoneName}<span className="mt-1 block text-xs font-normal text-muted">{e.name && e.zoneName !== e.name && `${e.zoneName} · `}{formatIssueMonth(e.issueMonth)}<br />{e.productModel === "square_v1" ? `${formatPrice(e.unitPriceCents ?? 0)} front · ${formatPrice(e.backUnitPriceCents ?? 0)} back` : `${formatPrice(e.unitPriceCents ?? 0)} per space`}</span>
            </Link>,
            <CampaignBadge key="s" edition={e} fullyReserved={stats.fullyReserved} />,
            `${stats.reservedUnits} of ${stats.sellableUnits}`,
            `${approved} of ${stats.reservations} approved`,
            <Link key="actions" href={`/admin/campaigns/${e.id}`} className="inline-flex min-h-11 items-center gap-1 font-medium text-accent hover:underline">Open campaign <AdminIcon name="right" className="size-4" /></Link>,
          ])}
        />
      )}
    </>
  );
}
