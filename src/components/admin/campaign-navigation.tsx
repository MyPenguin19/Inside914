import Link from "next/link";
import { CAMPAIGN_SECTIONS, campaignHref, type CampaignSection } from "@/lib/admin/workflow";

export function CampaignNavigation({ id, current }: { id: string; current: CampaignSection }) {
  return <nav aria-label="Campaign workspace" className="admin-tabs rounded-xl border border-line bg-surface p-1.5">
    {CAMPAIGN_SECTIONS.map(({ key, label }) => (
      <Link key={key} href={campaignHref(id, key)} aria-current={key === current ? "page" : undefined}>
        {label}
      </Link>
    ))}
  </nav>;
}
