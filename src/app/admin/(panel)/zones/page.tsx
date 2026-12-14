import { formatHouseholds } from "@/lib/format";
import { ZoneForm } from "@/components/admin/zone-form";
import { LoadError, PageHeader } from "@/components/admin/ui";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/primitives";
import { requireAdmin } from "@/lib/admin/auth";
import { listZones } from "@/lib/admin/data";
import { REGIONS } from "@/lib/catalog/regions";
import { FIRST_ZONE } from "@/lib/admin/first-campaign";

export default function ZonesPage() {
  return <div className="flex min-w-0 flex-col gap-5">
    <PageHeader title="Advertising areas" description="Set up each area once. Create a campaign when you are ready to plan a mailing there." />
    <Zones />
  </div>;
}

async function Zones() {
  const { supabase } = await requireAdmin();
  let zones;
  try { zones = await listZones(supabase); } catch { return <LoadError what="the zones" />; }
  const central = zones.find((z) => z.slug === FIRST_ZONE.slug);
  const nextArea = REGIONS.find((area) => !zones.some((zone) => zone.slug === area.slug));
  return <>

    <div className="grid items-start gap-4 md:grid-cols-2">
      {zones.map((zone) => <Card key={zone.id}>
        <h2 className="text-lg font-semibold">{zone.name}</h2>
        <p className="mt-1 text-sm text-muted">{zone.household_count ? `Approximately ${formatHouseholds(zone.household_count)} homes planned` : "Household estimate not set"}</p>
        <div className="mt-4">
          <ButtonLink href={`/admin/campaigns/new?area=${encodeURIComponent(zone.slug)}`} variant="secondary">
            New draft campaign<span className="sr-only"> for {zone.name}</span>
          </ButtonLink>
        </div>
        <details className="mt-4 border-t border-line pt-3">
          <summary className="text-sm font-medium">Edit area details</summary>
          <div className="mt-4"><ZoneForm zone={zone} prefix={zone.id} /></div>
        </details>
      </Card>)}
    </div>
    <Card><h2 className="mb-4 text-lg font-semibold">Add an advertising area</h2><ZoneForm zone={nextArea ? { ...nextArea, household_count: nextArea.slug === FIRST_ZONE.slug ? FIRST_ZONE.household_count : 0 } : { name: "", slug: "", household_count: 0 }} prefix="new-zone" /></Card>
    {central && <details className="text-sm"><summary className="cursor-pointer">Saved campaign proposal</summary><p className="my-3 text-muted">Load the January 2027 proposal. Review its dates before saving.</p><ButtonLink href="/admin/campaigns/new?draft=central-westchester-2027-01" variant="secondary">Prepare January 2027 draft</ButtonLink></details>}
  </>;
}
