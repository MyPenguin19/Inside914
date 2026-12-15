import type { Metadata } from "next";
import { Suspense } from "react";
import { GoogleAnalytics } from "@/components/google-analytics";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import localFont from "next/font/local";
import "./globals.css";

const dmSans = localFont({
  src: "../assets/fonts/DM-Sans-latin.woff2",
  weight: "100 1000",
  variable: "--font-dm-sans",
  adjustFontFallback: false,
});

const fraunces = localFont({
  src: [
    { path: "../assets/fonts/Fraunces-latin.woff2", style: "normal", weight: "100 900" },
    { path: "../assets/fonts/Fraunces-Italic-latin.woff2", style: "italic", weight: "100 900" },
  ],
  variable: "--font-fraunces",
  adjustFontFallback: false,
});

// Keep the admin workspace's existing text metrics without preloading its font on public pages.
const geistSans = localFont({
  src: "../assets/fonts/Geist-latin.woff2",
  weight: "100 900",
  variable: "--font-geist-sans",
  preload: false,
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Westchester Postcard Advertising | Inside914", template: "%s | Inside914" },
  description: "Shared postcard advertising for Westchester County businesses. Explore local mailing areas, see how the campaigns work and view available ad positions.",
  applicationName: SITE_NAME,
  verification: { google: "rMoAZMl3ESy4TOux7nGxSLj2NspSwIkUWYGhamKBcWE" },
  twitter: { card: "summary_large_image" },
  robots: process.env.VERCEL_ENV === "preview" ? { index: false, follow: false } : { index: true, follow: true },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${dmSans.variable} ${fraunces.variable} ${geistSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">
        {children}
        {process.env.VERCEL_ENV === "production" && <Suspense fallback={null}><GoogleAnalytics /></Suspense>}
      </body>
    </html>
  );
}
