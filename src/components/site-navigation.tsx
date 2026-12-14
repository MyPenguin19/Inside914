"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { HeaderCta } from "@/components/header-cta";
import { MARKETING_NAV } from "@/lib/marketing-content";

function CurrentPath({ onChange }: { onChange: (pathname: string) => void }) {
  const pathname = usePathname();
  useEffect(() => onChange(pathname), [pathname, onChange]);
  return null;
}

// Isolate both route consumers so the native disclosure and links stay
// mounted and a streamed update cannot close the menu or discard its focus.
export function SiteNavigation() {
  const [pathname, setPathname] = useState("");
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const dismissOutside = (event: Event) => {
      const disclosure = menu.current;
      if (disclosure?.open && event.target instanceof Node && !disclosure.contains(event.target)) {
        disclosure.open = false;
      }
    };
    document.addEventListener("pointerdown", dismissOutside, true);
    document.addEventListener("click", dismissOutside, true);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside, true);
      document.removeEventListener("click", dismissOutside, true);
    };
  }, []);
  const primary = (href: string) => href === "/how-it-works" || href === "/pricing";
  const link = (item: (typeof MARKETING_NAV)[number]) => (
    <Link key={item.href} href={item.href}
      aria-current={pathname === item.href ? "page" : item.href === "/areas" && pathname.startsWith("/areas/") ? "location" : undefined}
      className="site-nav-link" onClick={() => menu.current?.removeAttribute("open")}>
      {item.label}
    </Link>
  );

  return (
    <nav aria-label="Main" className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-x-1 text-sm lg:gap-x-2">
      <Suspense fallback={null}><CurrentPath onChange={setPathname} /></Suspense>
      <div className="hidden items-center gap-1 md:flex">
        {MARKETING_NAV.filter(item => primary(item.href)).map(link)}
      </div>
      <details ref={menu} className="group relative"
        onKeyDown={event => {
          if (event.key === "Escape" && menu.current?.open) {
            event.preventDefault();
            menu.current.open = false;
            menu.current.querySelector("summary")?.focus();
          }
        }}
        onBlur={event => {
          // Touch browsers may blur the summary without focusing the tapped link.
          // Closing on that null target hides the link before its click can fire.
          // Outside pointer taps are handled above; keyboard exits have a target.
          if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) {
            menu.current?.removeAttribute("open");
          }
        }}>
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 text-sm font-medium hover:text-accent md:gap-1 md:px-3 md:font-normal md:text-muted [&::-webkit-details-marker]:hidden">
          <span className="md:hidden">Menu</span>
          <svg aria-hidden="true" className="size-5 md:hidden" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
            <path d="M2 6h16M2 14h16" className="group-open:hidden" />
            <path d="m4 4 12 12M4 16 16 4" className="hidden group-open:block" />
          </svg>
          <span className="hidden md:inline">More</span>
          <svg aria-hidden="true" className="hidden size-4 group-open:rotate-180 md:block" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="m5 7.5 5 5 5-5" />
          </svg>
        </summary>
        <div className="absolute right-0 z-50 mt-2 max-h-[min(75dvh,26rem)] w-56 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-xl border border-line bg-surface p-2 shadow-md md:w-44">
          {MARKETING_NAV.map(item => primary(item.href) || item.href === "/areas"
            ? <div key={item.href} className="md:hidden">{link(item)}</div>
            : link(item))}
        </div>
      </details>
      <div className="ml-2 hidden md:block">
        <Suspense fallback={null}><HeaderCta /></Suspense>
      </div>
    </nav>
  );
}
