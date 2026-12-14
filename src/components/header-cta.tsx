"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";

// Keep the route reachable without a second primary action during booking.
const FOCUSED = /^\/(areas|book\/|editions\/)/;

export function HeaderCta() {
  const pathname = usePathname();
  if (FOCUSED.test(pathname)) {
    return (
      <Link href="/areas" className="site-nav-link"
        aria-current={pathname === "/areas" ? "page" : pathname.startsWith("/areas/") ? "location" : undefined}>
        Advertising Areas
      </Link>
    );
  }
  return <ButtonLink href="/areas">Explore Areas</ButtonLink>;
}
