import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LegalDocument, legalDocuments, LEGAL_VERSION } from "@/components/legal-document";
import { SUPPORT_EMAIL } from "@/lib/support";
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
    <main id="main-content" tabIndex={-1} className="page-width public-page flex-1">
      <div className="mx-auto max-w-[44rem]">
        <MarketingBreadcrumb label="Policies" />
        <LegalDoc params={params} />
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
    <LegalDocument document={isSummary ? POLICY_SUMMARIES[doc] : legalDocuments[doc as keyof typeof legalDocuments]}>
      <p className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
        {isSummary ? <>
          <span>Plain-language guide</span>
          <span>Policy dated <time dateTime={RESERVATION_POLICY.effectiveDate}>December 7, 2026</time></span>
        </> : <>
          <strong className="text-foreground">Effective date: <time dateTime={RESERVATION_POLICY.effectiveDate}>December 7, 2026</time>.</strong>{" "}
          <span>Version {LEGAL_VERSION}.</span>
        </>}
      </p>
      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
        <span>Operated by Inside Diagnostics LLC</span>
        <a className="content-link" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
      </p>
      {doc === "terms" && <p className="mt-4">These terms cover your ad space, the artwork you supply and what happens between reservation and mailing. Each area you choose is a separate campaign.</p>}
      {doc === "reservation-policy" && <p className="mt-4">A hold saves your spot while you finish booking. Once you confirm, you can use your private reservation link to request changes or a cancellation.</p>}
      {doc === "privacy" && <div className="mt-5 border-l-2 border-accent pl-4 text-sm leading-relaxed text-muted">
        <p className="font-semibold text-foreground">Website analytics notice · October 25, 2026</p>
        <p className="mt-1">We use Google Analytics on public marketing pages. It’s disabled on admin, checkout and private reservation pages. Google advertising features are off.</p>
      </div>}
      {doc === "privacy" && <a href="#directory-privacy-title" className="content-link mt-2 inline-flex min-h-11 items-center text-sm">What appears in the business directory?</a>}
    </LegalDocument>
    {doc === "privacy" && <section className="mt-6 space-y-3 border-t border-line pt-6 text-pretty leading-relaxed text-muted md:mt-8 md:pt-8" aria-labelledby="directory-privacy-title">
      <h2 id="directory-privacy-title" className="section-title text-foreground">Optional business directory</h2>
      <p className="text-sm">December 7, 2026</p>
      <p>If you opt in during booking, we may list your business name, category and website in the <Link href="/directory" className="content-link">public directory</Link> after payment and mailing. Inside914 can also approve a listing if the postcard never fills or mails.</p>
      <p>Listings may include areas from paid campaigns that have mailed and a business description managed by Inside914. Your contact name, email and phone number stay private.</p>
      <p>A listing can stay up after a campaign ends. A cancellation or refund may remove an automatic listing. A listing we approved manually may remain public regardless of payment or mailing.</p>
      <p>Inside914 can hide a listing. Withdrawing your consent removes it from public view. To update or remove your listing, <Link href="/contact" className="content-link">contact Inside914</Link>.</p>
      <p>We keep contact and reservation details private for campaign administration and follow-up. Removing a listing doesn’t delete reservation, payment or business records.</p>
    </section>}
    {isSummary && <p className="mt-6 border-t border-line pt-6 text-pretty leading-relaxed text-muted">
      For full details, read the <Link href="/legal/reservation-policy" className="content-link">reservation, cancellation and refund policy</Link> and <Link href="/legal/terms" className="content-link">advertising terms</Link>. Your accepted agreement and reservation-specific amount remain the governing record.
    </p>}
    <nav aria-label="Related policies" className="mt-6 border-t border-line pt-6">
      <h2 className="font-semibold">Other policies</h2>
      <ul className="mt-2 grid gap-x-6 sm:grid-cols-2">
        {POLICY_LINKS.filter(item => item.slug !== doc).map(item => (
          <li key={item.slug}><Link href={`/legal/${item.slug}`} className="footer-link text-sm underline">{item.label}</Link></li>
        ))}
      </ul>
    </nav>
  </>;
}
