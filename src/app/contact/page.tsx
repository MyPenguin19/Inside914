import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ContactMessageForm } from "@/components/contact-message-form";
import { SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_HREF } from "@/lib/support";
import { MARKETING_PAGES } from "@/lib/marketing-content";
import { MarketingBreadcrumb, MarketingPageSeo } from "@/components/marketing/page-seo";
import { marketingMetadata, SITE_URL } from "@/lib/seo";

const copy = MARKETING_PAGES["/contact"];
export const metadata = marketingMetadata("/contact", copy.title, copy.description);

export default function ContactPage() {
  return <>
    <SiteHeader />
    <MarketingPageSeo path="/contact" type="ContactPage" mainEntity={{ "@id": `${SITE_URL}/#organization` }} />
    <main id="main-content" tabIndex={-1} className="page-width public-page flex-1">
      <MarketingBreadcrumb label="Contact" />
      <div className="grid items-start gap-4 md:grid-cols-[2fr_3fr] md:gap-10 lg:gap-14">
        <div className="min-w-0">
          <h1 className="public-title">Contact Inside914</h1>
          <p className="mt-2 max-w-md leading-relaxed text-muted">Have a question about advertising? Send us a message.</p>
          <ul className="mt-2 flex flex-wrap gap-x-5 md:flex-col">
            <li><a href={`mailto:${SUPPORT_EMAIL}`} className="content-link inline-flex min-h-11 items-center">{SUPPORT_EMAIL}</a></li>
            <li><a href={SUPPORT_PHONE_HREF} className="content-link inline-flex min-h-11 items-center">{SUPPORT_PHONE}</a></li>
          </ul>
        </div>
        <section className="min-w-0 border-t border-line pt-4 md:border-t-0 md:border-l md:pt-0 md:pl-8">
          <h2 className="section-title mb-2">Send a message</h2>
          <ContactMessageForm />
        </section>
      </div>
    </main>
    <SiteFooter />
  </>;
}
