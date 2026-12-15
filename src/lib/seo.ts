import type { Metadata } from "next";
import { POLICY_LINKS } from "./legal/public-policies";

// Public SEO URLs only. Never add private tokens, checkout sessions, or admin routes.
export const SITE_URL = "https://inside914.com";
export const SITE_NAME = "Inside914";
export const PUBLIC_MARKETING_PATHS = ["/", "/how-it-works", "/areas", "/areas/central-westchester", "/areas/southern-westchester", "/areas/northern-westchester", "/areas/eastern-westchester", "/pricing", "/our-postcard", "/faq", "/contact", "/about", "/directory"] as const;
export const PUBLIC_POLICY_PATHS = POLICY_LINKS.map(({ slug }) => `/legal/${slug}` as const);
export const PUBLIC_INDEXABLE_PATHS = [...PUBLIC_MARKETING_PATHS, ...PUBLIC_POLICY_PATHS] as const;
export const PRIVATE_ROBOTS = { index: false, follow: false, noarchive: true } as const;
export const SOCIAL_IMAGE_ALT = "Inside914 — Westchester County shared postcard advertising";
export const PRIVATE_ROUTE_PREFIXES = ["admin", "account", "dashboard", "book", "reservation", "pay", "r", "api", "editions"] as const;

export function absoluteUrl(path = "/") {
  if (!path.startsWith("/") || path.startsWith("//") || /[?#\\]/.test(path)) {
    throw new Error("SEO URLs must be unparameterized paths on the canonical host");
  }
  return new URL(path, SITE_URL).toString();
}

// Page numbers are the only public query data included in canonical URLs.
export function publicPageUrl(path: string, page = 1) {
  const url = absoluteUrl(path);
  return path === "/directory" && Number.isSafeInteger(page) && page > 1 ? `${url}?page=${page}` : url;
}

export function marketingMetadata(path: (typeof PUBLIC_INDEXABLE_PATHS)[number], title: string, description: string, page = 1): Metadata {
  const url = publicPageUrl(path, page);
  const brandedTitle = `${title} | ${SITE_NAME}`;
  const image = { url: absoluteUrl("/opengraph-image"), width: 1200, height: 630, alt: SOCIAL_IMAGE_ALT };
  return {
    // Absolute avoids the root template duplicating the brand, including on the homepage.
    title: { absolute: brandedTitle },
    description,
    alternates: { canonical: url, ...(path === "/" ? { types: { "text/markdown": absoluteUrl("/index.md") } } : {}) },
    openGraph: { type: "website", siteName: SITE_NAME, locale: "en_US", title: brandedTitle, description, url, images: [image] },
    twitter: { card: "summary_large_image", title: brandedTitle, description, images: [image] },
  };
}
