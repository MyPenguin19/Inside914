import { ownerNotificationsConfigured } from "@/lib/operations/notifications";
import Link from "next/link";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { acknowledgeAlert } from "@/app/admin/operations-actions";
import { listCampaignSummaries } from "@/lib/admin/data";
import { campaignStats, attentionItems, artworkAwaitingReview, actionableBookingAlerts, alertBookingId, type BookingAlertState } from "@/lib/admin/metrics";
import { AdminIcon, type AdminIconName } from "./icon";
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
    const names = new Map(bookings.map(b => [b.id, b.contact?.businessName ?? b.reference]));
    data = { names, alerts: { ...alerts, error, data: visible.slice(0, pageSize) }, live, review: bookings.filter(artworkAwaitingReview).length };
  } catch {
    return <LoadError what="items needing attention" />;
  }
  const { names, alerts, live, review } = data;
  const groups = Map.groupBy(alerts.data ?? [], alert => alert.title);
  return <div className="grid min-w-0 gap-5 lg:col-start-2 lg:row-start-1">
    <section aria-label="Action needed" className="rounded-2xl border border-line bg-surface">
      <h2 className="px-5 py-4 text-lg font-semibold">Needs your attention</h2>
      {alerts.error && <p role="alert" className="px-5 pb-4 text-sm text-danger">Some alerts could not be loaded. Please refresh to check again.</p>}
      {!alerts.error && !alerts.data?.length && !live.length && !review && <p className="flex items-center gap-2 px-5 pb-5 text-sm text-accent">
        <AdminIcon name="check" />You’re caught up.
      </p>}
      {!!review && <Task icon="image" href="/admin/artwork" title={`Review ${review} ${review === 1 ? "ad" : "ads"}`} detail="Check new artwork and approve or request changes." />}
      {live.map((item, i) => <Task key={`${item.key}:${i}`} icon={item.key.includes("deadline") ? "clock" : "invoice"} title={item.title} detail={item.detail} href={item.href} tone={item.tone} />)}
      {groups.size > 0 && <div className="border-t border-line px-5 py-2">
        {(!!review || live.length > 0) && <h3 className="pt-2 pb-1 text-sm font-semibold">Recent updates</h3>}
        {[...groups].map(([title, items]) => <details key={title} className="group text-sm">
          <summary className="flex min-h-12 list-none items-center gap-2 py-2 hover:text-accent">
            <AdminIcon name="right" className="size-4 text-muted group-open:rotate-90" />
            <span className="min-w-0 flex-1">{title}</span>
            <span className="rounded-full bg-background-soft px-2.5 py-1 text-xs font-medium text-muted">
              {items.length}<span className="sr-only"> {items.length === 1 ? "update" : "updates"}</span>
            </span>
          </summary>
          <ul className="divide-y divide-line rounded-xl bg-background px-3">{items.map(a => <li className="flex flex-wrap items-center justify-between gap-x-2 py-2" key={a.id}>
            <div className="min-w-0 flex-1 basis-32">
              <Link className="font-medium text-accent underline underline-offset-4" href={a.href}>{names.get(alertBookingId(a) ?? "") || "Open details"}</Link>
              <p className="mt-1 text-xs text-muted">{formatTimestamp(a.created_at)}</p>
            </div>
            <form action={acknowledgeAlert}><input type="hidden" name="id" value={a.id} /><button className="min-h-11 text-xs text-muted hover:underline">Dismiss alert</button></form>
          </li>)}</ul>
        </details>)}
      </div>}
      {!ownerNotificationsConfigured() && <p className="px-5 pt-1 pb-4 text-xs text-muted">Email updates are off. Check Home for new alerts.</p>}
    </section>
  </div>;
}

function Task({ icon, title, detail, href, tone = "info" }: {
  icon: AdminIconName; title: string; detail: string; href: string; tone?: "warning" | "danger" | "info";
}) {
  const color = tone === "danger" ? "bg-danger-soft text-danger" : tone === "warning" ? "bg-warning-soft text-warning" : "bg-accent-soft text-accent";
  return <div className="group relative flex items-start gap-3 border-t border-line px-5 py-4 hover:bg-background">
    <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${color}`}><AdminIcon name={icon} /></span>
    <div className="min-w-0 flex-1 text-sm">
      <Link href={href} className="font-semibold after:absolute after:inset-0 group-hover:text-accent">{title}</Link>
      <p className="mt-1 text-muted">{detail}</p>
    </div>
    <AdminIcon name="arrow" className="mt-0.5 size-4 text-accent" />
  </div>;
}
