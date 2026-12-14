"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AdminIcon, type AdminIconName } from "./icon";

const workspace = [
  { href: "/admin", label: "Home", icon: "home" },
  { href: "/admin/campaigns", label: "Campaigns", icon: "campaign" },
  { href: "/admin/advertisers", label: "Advertisers", icon: "people" },
  { href: "/admin/artwork", label: "Review artwork", icon: "image" },
  { href: "/admin/payments", label: "Payments", icon: "invoice" },
] as const;

const tools = [
  { href: "/admin/directory", label: "Business directory", icon: "directory" },
  { href: "/admin/routes", label: "Route planner", icon: "route" },
  { href: "/admin/zones", label: "Advertising areas", icon: "pin" },
  { href: "/admin/settings", label: "Settings", icon: "settings" },
] as const;

export const ADMIN_NAV = [...workspace, ...tools] as const;

const isActive = (pathname: string, href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

// The mobile disclosure exposes every destination without horizontal scrolling.
export function AdminNav({ account }: { account: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const nav = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !nav.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);
  const item = ({ href, label, icon }: { href: string; label: string; icon: AdminIconName }) => (
    <li key={href}>
      <Link
        href={href}
        onNavigate={() => setOpen(false)}
        aria-current={isActive(pathname, href) ? "page" : undefined}
        className={`flex items-center gap-3 min-h-11 whitespace-nowrap rounded-lg px-3 py-3 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
          isActive(pathname, href) ? "bg-accent-soft font-semibold text-accent" : "font-medium text-muted hover:bg-background-soft hover:text-foreground"
        }`}
      >
        <AdminIcon name={icon} />{label}
      </Link>
    </li>
  );
  return (
    <nav ref={nav} aria-label="Admin" onKeyDown={(event) => {
      if (event.key === "Escape" && open) {
        setOpen(false);
        toggle.current?.focus();
      }
    }} onBlur={(event) => {
      // Touch browsers may blur the toggle without focusing the tapped link.
      // Outside taps are handled by pointerdown; only a known focus exit closes here.
      if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
      <button ref={toggle} type="button" aria-expanded={open} aria-controls="admin-menu" onClick={() => setOpen(!open)}
        className="flex min-h-11 items-center gap-2 rounded-lg border border-line px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent lg:hidden">
        {open ? "Close menu" : "Menu"}
        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
          {open ? <path d="m5 5 10 10M15 5 5 15" /> : <path d="M3 5h14M3 10h14M3 15h14" />}
        </svg>
      </button>
      <div id="admin-menu" className={`${open ? "block" : "hidden"} absolute inset-x-0 top-full z-30 max-h-[calc(100dvh-5rem)] overflow-y-auto border-b border-line bg-surface px-4 pb-4 shadow-lg lg:static lg:block lg:max-h-none lg:overflow-visible lg:border-0 lg:p-0 lg:shadow-none`}>
        <p className="admin-caption">Workspace</p>
        <ul className="mt-2 grid gap-0.5">{workspace.map(item)}</ul>
        <p className="admin-caption mt-5 border-t border-line pt-5">Tools &amp; settings</p>
        <ul className="mt-2 grid gap-0.5">{tools.map(item)}</ul>
        <div className="mt-3 border-t border-line pt-3 lg:hidden">{account}</div>
      </div>
    </nav>
  );
}
