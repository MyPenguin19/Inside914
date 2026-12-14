import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ButtonLink } from "@/components/ui/button";
import { MARKETING_NAV } from "@/lib/marketing-content";
import { MarketingBreadcrumb } from "./page-seo";

export function MarketingPage({ path, title, intro, children }: {
  path: (typeof MARKETING_NAV)[number]["href"] | "/about" | "/directory"; title: string; intro: string; children: ReactNode;
}) {
  const label = path === "/about" ? "About" : path === "/directory" ? "Business Directory" : MARKETING_NAV.find(item => item.href === path)!.label;
  return <>
    <SiteHeader />
    <main id="main-content" tabIndex={-1} className="page-width public-page flex-1">
      <MarketingBreadcrumb label={label} />
      <div className="border-b border-line pb-5">
        <h1 className="public-title">{title}</h1>
        <p className="mt-2 max-w-3xl text-pretty leading-relaxed text-muted">{intro}</p>
      </div>
      {children}
      {path !== "/directory" && (
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-5">
          <ButtonLink href="/areas">Explore Advertising Areas</ButtonLink>
          <span className="text-sm text-muted">$0 to reserve · No credit card required</span>
        </div>
      )}
    </main>
    <SiteFooter />
  </>;
}
