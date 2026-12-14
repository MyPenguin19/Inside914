import { safeDirectoryWebsite } from "@/lib/directory";

export function DirectoryWebsiteLink({ businessName, website }: { businessName: string; website: string | null }) {
  const href = website ? safeDirectoryWebsite(website) : null;
  if (!href) return null;

  // Owner requirement: all directory business links are standard followable links.
  // Keep rel fixed here; noopener only protects the tab and does not restrict crawling.
  return <a href={href} rel="noopener" target="_blank" className="content-link inline-flex min-h-11 items-center justify-self-start text-sm" aria-label={`Visit ${businessName} website (opens in a new tab)`}>
    Visit website <span aria-hidden="true" className="ml-2">↗</span>
  </a>;
}
