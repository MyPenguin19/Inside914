import Link from "next/link";
import { SUPPORT_EMAIL, SUPPORT_PHONE, SUPPORT_PHONE_HREF } from "@/lib/support";
import { REGIONS } from "@/lib/catalog/regions";
import { Logo } from "@/components/site-header";
import { POLICY_LINKS } from "@/lib/legal/public-policies";

function FooterToggle({ children }: { children: string }) {
  return (
    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-1 text-sm font-medium hover:text-accent [&::-webkit-details-marker]:hidden">
      {children}
      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="size-4 shrink-0 text-muted group-open:rotate-180">
        <path d="m5 7.5 5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </summary>
  );
}

function PolicyLinks() {
  return (
    <ul className="text-sm text-muted lg:flex lg:flex-wrap lg:gap-x-5 lg:text-xs">
      {POLICY_LINKS.map(item => (
        <li key={item.slug}><Link href={`/legal/${item.slug}`} className="footer-link">{item.label}</Link></li>
      ))}
    </ul>
  );
}

export function SiteFooter({ home = false }: { home?: boolean }) {
  return (
    <footer className="mt-auto border-t border-line bg-background-soft">
      <div className="page-width py-4 lg:py-5">
        <div className="flex flex-col justify-between gap-x-6 text-sm md:flex-row md:flex-wrap md:items-center">
          <div className="flex flex-wrap items-center justify-between gap-x-3 sm:justify-start sm:gap-x-6">
            <Logo />
            <nav aria-label="Explore Inside914" className="flex gap-x-4 font-medium sm:gap-x-6">
              <Link href="/about" className="footer-link">About<span className="sr-only"> Inside914</span></Link>
              <Link href="/contact" className="footer-link">Contact us</Link>
            </nav>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-x-3 text-muted sm:justify-start sm:gap-x-6">
            <a href={SUPPORT_PHONE_HREF} className="footer-link gap-2">
              <svg aria-hidden="true" className="size-4 shrink-0 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
                <path d="M5 3h3l2 5-2.5 2.5a16 16 0 0 0 6 6L16 14l5 2v3a2 2 0 0 1-2 2C10 20 4 14 3 5a2 2 0 0 1 2-2Z" />
              </svg>
              {SUPPORT_PHONE}
            </a>
            <a href={`mailto:${SUPPORT_EMAIL}`} className="footer-link gap-2">
              <svg aria-hidden="true" className="size-4 shrink-0 text-accent" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <path d="m3 6 9 7 9-7" />
              </svg>
              {SUPPORT_EMAIL}
            </a>
          </div>
        </div>
        {/* The homepage already has all four area guides directly above the footer. */}
        {!home && (
          <nav aria-label="Regional advertising" className="mt-2 border-t border-line">
            <details className="group" name="footer-links">
              <FooterToggle>Advertising areas</FooterToggle>
              <ul className="flex flex-col gap-x-6 text-sm text-muted sm:flex-row sm:flex-wrap">
                <li><Link href="/areas" className="footer-link">All advertising areas</Link></li>
                {REGIONS.map(area => <li key={area.slug}><Link href={`/areas/${area.slug}`} className="footer-link">{area.name}</Link></li>)}
              </ul>
            </details>
          </nav>
        )}
        <div className={`flex flex-col border-t border-line lg:flex-row-reverse lg:flex-wrap lg:items-center lg:justify-between lg:gap-x-4 lg:pt-3 ${home ? "mt-2 lg:mt-4" : ""}`}>
          <nav aria-label="Policies">
            <details name="footer-links" className="group border-b border-line lg:hidden">
              <FooterToggle>Policies</FooterToggle>
              <PolicyLinks />
            </details>
            <div className="hidden lg:block"><PolicyLinks /></div>
          </nav>
          <p className="mt-3 text-xs leading-relaxed text-muted lg:mt-0">Inside914 is operated by Inside Diagnostics LLC.</p>
        </div>
      </div>
    </footer>
  );
}
