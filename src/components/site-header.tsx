import Link from "next/link";
import { BrandMark } from "@/components/brand-mark";
import { SiteNavigation } from "@/components/site-navigation";

export function Logo() {
  return (
    <Link href="/" aria-label="Inside 914 home" className="site-logo inline-flex min-h-11 shrink-0 items-center text-2xl">
      <BrandMark />
    </Link>
  );
}

export function SiteHeader() {
  return (
    <>
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <header className="site-masthead relative top-0 z-40 border-b border-line bg-background lg:sticky">
        <div className="page-width flex flex-wrap items-center justify-between gap-x-4 py-2.5 md:py-4">
          <Logo />
          <SiteNavigation />
        </div>
      </header>
    </>
  );
}
