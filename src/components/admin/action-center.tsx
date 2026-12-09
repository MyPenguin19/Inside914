import { ownerNotificationsConfigured } from "@/lib/operations/notifications";
import Link from "next/link";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { acknowledgeAlert } from "@/app/admin/operations-actions";
import { listCampaignSummaries } from "@/lib/admin/data";
import { campaignStats, attentionItems, artworkAwaitingReview, actionableBookingAlerts, alertBookingId, type BookingAlertState } from "@/lib/admin/metrics";
import { LoadError } from "./ui";
import { formatTimestamp } from "@/lib/format-admin";

export async function ActionCenter() {
  const { supabase, now } = await requireAdmin();
  let data;
  try {
    const pageSize = 12;
    const readAlerts = (offset: number) => supabase.from("operational_alerts")
      .select("id,title,href,created_at,kind,logical_key").is("resolved_at", null)
      .order("created_at", { ascending: false }).order("id", { ascending: false }).range(offset, offset + pageSize - 1);
    const [alerts, summaries] = await Promise.all([
      readAlerts(0),
      listCampaignSummaries(supabase),
    ]);
    const live = summaries.flatMap(({ edition: e, slots, bookings }) => attentionItems(e, campaignStats(e, slots, bookings, now), [], now).map(item => ({ ...item, title: `${e.name ?? e.zoneName}: ${item.title}` })));
    const bookings = summaries.flatMap(s => s.bookings);
    let rows = alerts.data ?? [];
    const alertBookings: BookingAlertState[] = [...bookings];
    const checkedIds = new Set(bookings.map(b => b.id));
    const filterAlerts = async (page: typeof rows) => {
      const missing = [...new Set(page.map(alertBookingId).filter((id): id is string => !!id && !checkedIds.has(id) && z.uuid().safeParse(id).success))];
      // Current campaign summaries omit finished/archived campaigns. Verify only
      // the missing alert targets, through the admin session, without changing history.
      if (missing.length) {
        const result = await supabase.from("bookings").select("id,status,booking_artwork(status,crop_width,review_status,updated_at)").in("id", missing);
        if (result.error) throw new Error("Could not verify historical booking alerts");
        missing.forEach(id => checkedIds.add(id));
        alertBookings.push(...result.data.map(b => ({
          id: b.id, status: b.status,
          artwork: b.booking_artwork ? { status: b.booking_artwork.status, cropped: b.booking_artwork.crop_width !== null, updatedAt: b.booking_artwork.updated_at } : null,
          artworkReview: b.booking_artwork?.review_status as BookingAlertState["artworkReview"],
        })));
      }
      return actionableBookingAlerts(page, alertBookings);
    };
    const visible = await filterAlerts(rows);
    let offset = rows.length;
    let error = alerts.error;
    // A page of stale events must not conceal older actionable alerts.
    while (!error && rows.length === pageSize && visible.length < pageSize) {
      const next = await readAlerts(offset);
      error = next.error;
      rows = next.data ?? [];
      offset += rows.length;
      visible.push(...await filterAlerts(rows));
    }
    data = { alerts: { ...alerts, error, data: visible.slice(0, pageSize) }, live, review: bookings.filter(artworkAwaitingReview).length };
  } catch {
    return <LoadError what="items needing attention" />;
  }
  const { alerts, live, review } = data;
  const groups = Map.groupBy(alerts.data ?? [], alert => alert.title);
  return <section aria-label="Action needed" className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
    <h2 className="text-xl font-semibold">Needs your attention</h2>
    {alerts.error && <p role="alert" className="mt-3 text-sm">Some alerts could not be loaded. Please refresh to check again.</p>}
    {!alerts.error && !alerts.data?.length && !live.length && !review && <p className="mt-3 text-muted">You’re caught up. Open a campaign below to keep working.</p>}
    <div className="mt-2 divide-y divide-line">
      {!!review && <div className="py-3"><Link className="font-medium underline underline-offset-4" href="/admin/artwork">Review {review} {review === 1 ? "ad" : "ads"}</Link><p className="mt-1 text-sm text-muted">New artwork is ready for you to check.</p></div>}
      {live.map((item, i) => <div className="py-3" key={`${item.key}:${i}`}><Link className="font-medium underline underline-offset-4" href={item.href}>{item.title}</Link><p className="mt-1 text-sm text-muted">{item.detail}</p></div>)}
      {[...groups].map(([title, items]) => <details key={title} className="py-3 text-sm">
        <summary className="cursor-pointer font-medium">{title} <span className="ml-2 rounded-full bg-background-soft px-2 py-1 text-xs text-muted">{items.length} {items.length === 1 ? "update" : "updates"}</span></summary>
        <ul className="mt-3 divide-y divide-line">{items.map(a => <li className="flex flex-wrap items-center justify-between gap-3 py-2" key={a.id}>
          <div><Link className="underline underline-offset-4" href={a.href}>Open details</Link><p className="mt-1 text-xs text-muted">{formatTimestamp(a.created_at)}</p></div>
          <form action={acknowledgeAlert}><input type="hidden" name="id" value={a.id} /><button className="min-h-11 rounded-lg border border-line px-3">Dismiss alert</button></form>
        </li>)}</ul>
      </details>)}
    </div>
    {!ownerNotificationsConfigured() && <p className="mt-3 text-xs text-muted">Email updates are off. Check Home for new alerts.</p>}
  </section>;
}
