import { FaqItem } from "@/components/marketing/advertising-details";
import Link from "next/link";
import { MarketingPage } from "@/components/marketing/marketing-page";
import { MarketingPageSeo } from "@/components/marketing/page-seo";
import { ADVERTISING_FAQ, MARKETING_PAGES } from "@/lib/marketing-content";
import { marketingMetadata } from "@/lib/seo";
import { faqQuestions } from "@/lib/structured-data";

const copy = MARKETING_PAGES["/faq"];
export const metadata = marketingMetadata("/faq", copy.title, copy.description);

export default function FaqPage() {
  return <MarketingPage path="/faq" title="Postcard advertising questions, answered." intro="Choose a question to read about reservations, payment, mailing or artwork.">
    <MarketingPageSeo path="/faq" type="FAQPage" mainEntity={faqQuestions} />
    {[
      { title: "Getting started", start: 0, end: 4 },
      { title: "Payment and reservations", start: 4, end: 8 },
      { title: "Mailing and layout", start: 8, end: ADVERTISING_FAQ.length },
    ].map(({ title, start, end }) => (
      <section key={title} className="grid items-start gap-x-8 border-b border-line py-3 md:grid-cols-[1fr_2fr]">
        <h2 className="section-title py-2">{title}</h2>
        <div className="divide-y divide-line">
          {ADVERTISING_FAQ.slice(start, end).map(({ q, a }, index) => (
            <section key={q} id={`question-${start + index + 1}`}>
              <FaqItem q={q} a={a} />
            </section>
          ))}
        </div>
      </section>
    ))}
    <p className="mt-5 text-sm leading-relaxed text-muted">Still have a question? <Link href="/contact" className="content-link">Send us a message</Link>, check <Link href="/pricing" className="content-link">pricing</Link> or read the <Link href="/legal/reservation-policy" className="content-link">reservation policy</Link>.</p>
  </MarketingPage>;
}
