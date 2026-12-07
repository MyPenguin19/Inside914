import { safeDirectoryWebsite } from "@/lib/directory";

export function DirectoryWebsiteLink({ businessName, website }: { businessName: string; website: string | null }) {
  const href = website ? safeDirectoryWebsite(website) : null;
  if (!href) return null;

  // Owner requirement: all directory business links are standard followable links.
  // Keep rel fixed here; noopener only protects the tab and does not restrict crawling.
  return <a href={href} rel="noopener" target="_blank" className="mt-5 inline-flex min-h-11 items-center font-medium underline underline-offset-4" aria-label={`Visit ${businessName} website (opens in a new tab)`}>
    Visit website <span aria-hidden="true" className="ml-2">↗</span>
  </a>;
}
