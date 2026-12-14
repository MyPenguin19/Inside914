import Link from "next/link";
import { ActionCenter } from "@/components/admin/action-center";
import { requireAdmin } from "@/lib/admin/auth";
import { listCampaignSummaries } from "@/lib/admin/data";
import { ButtonLink } from "@/components/ui/button";
import { CampaignBadge, EmptyState, LoadError, PageHeader } from "@/components/admin/ui";
import { campaignStats } from "@/lib/admin/metrics";
import { AdminIcon } from "@/components/admin/icon";
import { formatIssueMonth } from "@/lib/format";

export default function Page() {
  return <Home />;
}

function Home() {
  return <div className="space-y-6">
    <PageHeader title="Manage Inside914">
      <ButtonLink href="/admin/campaigns/new"><AdminIcon name="plus" />New campaign</ButtonLink>
    </PageHeader>
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
      <ActionCenter />
      <CurrentCampaigns />
    </div>
    <details className="rounded-2xl border border-line bg-surface px-5 py-4 text-sm">
      <summary className="cursor-pointer font-semibold">How to run a mailing</summary>
      <ol className="mt-5 grid gap-5 sm:grid-cols-2">
        {[
          ["1. Set up a campaign", "Choose one area, set the price and dates, then open reservations.", "/admin/campaigns/new"],
          ["2. Manage advertisers", "Open your campaign to invite businesses and see who has reserved each space.", "/admin/campaigns"],
          ["3. Review artwork", "Check the ads and request changes where needed. Each ad keeps its review history.", "/admin/artwork"],
          ["4. Print & mail", "In your campaign, prepare the postcard, approve the printer’s proof, review payments and record the mailing.", "/admin/campaigns"],
        ].map(([title, description, href]) => <li key={title}><Link href={href} className="font-semibold underline underline-offset-4">{title}</Link><p className="mt-2 text-sm text-muted">{description}</p></li>)}
      </ol>
      <p className="mt-5 border-t border-line pt-4 text-sm text-muted">Advertising areas and the permanent house ad are reusable settings. Set them up once and use them across campaigns.</p>
    </details>
  </div>;
}

async function CurrentCampaigns() {
  const { supabase, now } = await requireAdmin();
  let campaigns;
  try {
    campaigns = (await listCampaignSummaries(supabase)).slice(0, 6);
  } catch {
    return <LoadError what="your workspace" />;
  }
  return (
    <section aria-labelledby="current-campaigns" className="min-w-0 rounded-2xl border border-line bg-surface lg:col-start-1 lg:row-start-1">
      <div className="flex flex-wrap items-center justify-between gap-x-3 px-5 py-4">
        <h2 id="current-campaigns" className="text-lg font-semibold">Your current campaigns</h2>
        <Link href="/admin/campaigns" className="flex items-center gap-1 py-1 text-sm font-medium text-accent hover:underline">
          View all campaigns <AdminIcon name="arrow" className="size-4" />
        </Link>
      </div>
      {campaigns.length ? <ul>
        {campaigns.map(({ edition: e, slots, bookings }) => {
          const stats = campaignStats(e, slots, bookings, now);
          const name = e.name ?? e.zoneName;
          return <li key={e.id} className="border-t border-line">
            <Link href={`/admin/campaigns/${e.id}`}
              className="group flex items-center gap-3 px-5 py-4 hover:bg-background sm:gap-5">
              <div className="min-w-0 flex-1">
                <h3 className="font-semibold group-hover:text-accent"><span className="sr-only">Open campaign </span>{name}</h3>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted">
                  <span>{name !== e.zoneName && `${e.zoneName} · `}{formatIssueMonth(e.issueMonth)}</span>
                  <CampaignBadge edition={e} fullyReserved={stats.fullyReserved} />
                </div>
              </div>
              <div className="w-20 shrink-0 sm:w-28">
                <p className="text-xs text-muted"><strong className="text-sm font-semibold text-foreground">{stats.reservedUnits}/{stats.sellableUnits}</strong> reserved</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-line">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${stats.sellableUnits ? 100 * stats.reservedUnits / stats.sellableUnits : 0}%` }} />
                </div>
              </div>
              <AdminIcon name="right" className="size-4 text-muted group-hover:text-accent" />
            </Link>
          </li>;
        })}
      </ul> : <EmptyState title="Ready for your next mailing?">Create a campaign to choose its area, price and dates. It starts as a private draft.</EmptyState>}
    </section>
  );
}
