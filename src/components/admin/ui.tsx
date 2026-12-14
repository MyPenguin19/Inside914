import Link from "next/link";
import type { ReactNode } from "react";
import { AdminIcon } from "./icon";
import { campaignStatusLabel } from "@/lib/admin/workflow";
import type { AdminEdition } from "@/lib/admin/metrics";
import { StatusBadge, type Tone } from "@/components/ui/primitives";

// Small building blocks shared by the admin pages.

export function PageHeader({ title, description, children }: { title: string; description?: ReactNode; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-1 basis-60">
        <h1 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">{title}</h1>
        {description && <p className="mt-1.5 text-sm leading-relaxed text-muted">{description}</p>}
      </div>
      {children && <div className="flex max-w-full flex-wrap items-center gap-2">{children}</div>}
    </header>
  );
}

export function Stat({ label, value, note, href }: { label: string; value: string; note?: string; href?: string }) {
  const body = (
    <div className="flex h-full flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-surface px-4 py-3 sm:block sm:p-5">
      <p className="text-sm font-medium text-muted">{label}</p>
      <p className="text-xl font-semibold tracking-tight sm:mt-1 sm:text-2xl">{value}</p>
      {note && <p className="w-full text-xs text-muted sm:mt-1">{note}</p>}
    </div>
  );
  return href ? (
    <Link href={href} className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
      {body}
    </Link>
  ) : (
    body
  );
}

export function RecordLink({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="inline-flex min-h-7 max-w-full items-center gap-1 font-semibold text-accent underline-offset-4 hover:underline">
    {children}<AdminIcon name="right" className="size-3.5" />
  </Link>;
}

export function CampaignBadge({ edition, fullyReserved, operation }: {
  edition: AdminEdition;
  fullyReserved: boolean;
  operation?: string;
}) {
  const open = edition.status === "open" && !edition.pausedAt && !edition.archivedAt;
  const label = open && fullyReserved ? "Fully reserved" : campaignStatusLabel(edition);
  return <StatusBadge tone={open ? "success" : edition.pausedAt ? "warning" : "neutral"}>
    {operation ?? label}
  </StatusBadge>;
}

export function Badge({ label }: { label: { text: string; tone: Tone } }) {
  return <StatusBadge tone={label.tone}>{label.text}</StatusBadge>;
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line-strong bg-surface px-6 py-10 text-center">
      <p className="font-medium">{title}</p>
      {children && <div className="mt-1 text-sm text-muted">{children}</div>}
    </div>
  );
}

export function LoadError({ what }: { what: string }) {
  return (
    <div role="alert" className="rounded-2xl bg-danger-soft px-5 py-4 text-sm text-danger">
      We couldn&apos;t load {what} right now. Please refresh in a moment.
    </div>
  );
}

export function Pagination({ page, total, pageSize, href }: { page: number; total: number; pageSize: number; href: (page: number) => string }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
      <span className="text-muted">
        Page {page} of {pages} · {total} total
      </span>
      <span className="flex gap-2">
        {page > 1 && (
          <Link href={href(page - 1)} className="rounded-full border border-line px-4 py-2 hover:border-foreground">
            Previous
          </Link>
        )}
        {page < pages && (
          <Link href={href(page + 1)} className="rounded-full border border-line px-4 py-2 hover:border-foreground">
            Next
          </Link>
        )}
      </span>
    </nav>
  );
}

export function DetailList({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-3 text-sm sm:grid-cols-2">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs text-muted">{label}</dt>
          <dd className="mt-0.5 font-medium">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
