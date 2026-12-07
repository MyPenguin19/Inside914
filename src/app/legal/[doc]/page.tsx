import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LegalDocument, legalDocuments, LEGAL_VERSION } from "@/components/legal-document";
import { RESERVATION_POLICY } from "@/lib/legal/release";
import { MarketingBreadcrumb } from "@/components/marketing/page-seo";
import Link from "next/link";
import { POLICY_LINKS, POLICY_SUMMARIES } from "@/lib/legal/public-policies";
import { marketingMetadata } from "@/lib/seo";
import { pageStructuredData } from "@/lib/structured-data";

// Current public policies inherit the root's production/preview indexing policy.
export async function generateMetadata({ params }: PageProps<"/legal/[doc]">): Promise<Metadata> {
  const { doc } = await params;
  const policy = POLICY_LINKS.find(item => item.slug === doc);
  if (!policy) return { robots: { index: false, follow: false } };
  return marketingMetadata(`/legal/${policy.slug}`, policy.title, policy.description);
}
export function generateStaticParams() {
  return POLICY_LINKS.map(({ slug: doc }) => ({ doc }));
}

export default function LegalPage({ params }: PageProps<"/legal/[doc]">) {
  return <>
    <SiteHeader />
    <main id="main-content" tabIndex={-1} className="page-width flex-1 py-10 sm:py-14">
      <div className="mx-auto max-w-3xl">
      <MarketingBreadcrumb label="Policies" />
      <Suspense fallback={<div className="mt-6 h-64 animate-pulse rounded-2xl bg-surface" />}>
        <LegalDoc params={params} />
      </Suspense>
      </div>
    </main>
    <SiteFooter />
  </>;
}

async function LegalDoc({ params }: { params: PageProps<"/legal/[doc]">["params"] }) {
  const { doc } = await params;
  const policy = POLICY_LINKS.find(item => item.slug === doc);
  const isSummary = Object.hasOwn(POLICY_SUMMARIES, doc);
  if (!policy || (!isSummary && !Object.hasOwn(legalDocuments, doc))) notFound();
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(pageStructuredData(`/legal/${policy.slug}`, policy.title, policy.description)).replace(/</g, "\\u003c") }} />
    <p className="rounded-xl border border-line bg-background-soft px-5 py-4 text-sm text-muted">
      {isSummary ? <>Updated <time dateTime="2026-12-07">December 7, 2026</time> · Plain-language guide</> : <><strong className="text-foreground">Effective date: <time dateTime={RESERVATION_POLICY.effectiveDate}>December 7, 2026</time>.</strong>{" "}Version {LEGAL_VERSION}.</>}
    </p>
    {doc === "privacy" && <p className="mt-6 rounded-lg border border-line px-4 py-3 text-sm text-muted">
      <strong className="text-foreground">Website analytics notice — October 25, 2026.</strong>{" "}
      Our public marketing pages use Google Analytics to understand website visits. Analytics is disabled on administrator,
      checkout and private reservation pages. Google advertising features are disabled.
    </p>}
    <LegalDocument document={isSummary ? POLICY_SUMMARIES[doc] : legalDocuments[doc as keyof typeof legalDocuments]} />
    {doc === "privacy" && <section className="mt-8 rounded-xl border border-line bg-surface p-5 text-sm leading-relaxed text-muted" aria-labelledby="directory-privacy-title">
      <h2 id="directory-privacy-title" className="font-semibold text-foreground">Optional business directory — December 7, 2026</h2>
      <p className="mt-3">If you opt in during booking, your business name, category and website may appear in our public directory after payment and mailing or with Inside914’s approval, even if the postcard does not fill or mail. Where applicable, listings show areas from paid, mailed campaigns, and may include a business description managed by Inside914. Your contact name, email and phone number remain private.</p>
      <p className="mt-3">Listings may remain after a campaign ends. Contact and reservation records are kept privately for campaign administration and follow-up. A refund or cancellation may remove an automatic listing; a manually approved listing can remain regardless of payment or mailing. Inside914 can hide a listing, and removing directory consent prevents it from appearing publicly. To correct or remove a listing, <Link href="/contact" className="underline underline-offset-4">contact Inside914</Link>. Removing a public listing does not delete reservation, payment or business records.</p>
    </section>}
    {isSummary && <p className="mt-8 rounded-xl border border-line bg-surface p-5 leading-relaxed text-muted">
      Read the full <Link href="/legal/reservation-policy" className="underline underline-offset-4">reservation, cancellation and refund policy</Link> and <Link href="/legal/terms" className="underline underline-offset-4">advertising terms</Link> for the complete conditions. Your accepted agreement and reservation-specific amount remain the governing record.
    </p>}
    <nav aria-label="Related policies" className="mt-10 border-t border-line pt-6">
      <h2 className="font-semibold">Other policies</h2>
      <ul className="mt-3 flex flex-wrap gap-x-6">
        {POLICY_LINKS.filter(item => item.slug !== doc).map(item => <li key={item.slug}><Link href={`/legal/${item.slug}`} className="footer-link text-sm underline">{item.label}</Link></li>)}
      </ul>
    </nav>
  </>;
}
