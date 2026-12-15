import type { ReactNode } from "react";
import policies from "@/lib/legal/versions/2026-12-07-invoice-1.json";
import { SUPPORT_EMAIL } from "@/lib/support";
import { SITE_URL } from "@/lib/seo";
import type { PolicyDocument } from "@/lib/legal/public-policies";

// Immutable owner-approved text is shared by the renderer and the version archive.
export const legalDocuments = policies.documents;
export const LEGAL_VERSION = policies.version;

function InlineText({ text }: { text: string }) {
  return text.split(/(\*\*[^*]+\*\*|Info@inside914\.com|https:\/\/inside914\.com)/g).map((part, i) => {
    if (part.startsWith("**")) return <strong key={i} className="text-foreground">{part.slice(2, -2)}</strong>;
    if (part === SUPPORT_EMAIL) return <a key={i} className="content-link" href={`mailto:${SUPPORT_EMAIL}`}>{part}</a>;
    if (part === SITE_URL) return <a key={i} className="content-link" href={SITE_URL}>{SITE_URL}</a>;
    return part;
  });
}

export function LegalDocument({ document, children }: { document: PolicyDocument; children?: ReactNode }) {
  return <article className="min-w-0 text-pretty leading-relaxed">
    <h1 className="public-title mt-6 md:mt-8">Inside914 — {document.title}</h1>
    {children}
    {document.intro && <p className="mt-4">{document.intro}</p>}
    <details className="group mt-6 border-y border-line">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 font-medium [&::-webkit-details-marker]:hidden">
        On this page <span aria-hidden="true" className="text-xl group-open:rotate-45">+</span>
      </summary>
      <nav aria-label="Policy sections" className="pb-3">
        <ul className="sm:columns-2 sm:gap-6">
          {document.sections.map((section, index) => (
            <li key={section.heading} className="break-inside-avoid">
              <a href={`#policy-section-${index + 1}`} className="inline-flex min-h-11 max-w-full items-center py-2 text-sm underline underline-offset-4 hover:text-accent">
                {section.heading}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </details>
    {document.sections.map((section, index) => (
      <section id={`policy-section-${index + 1}`} key={section.heading} className="border-b border-line py-6 last:border-0 last:pb-0 md:py-8">
        <h2 className="section-title text-balance">{section.heading}</h2>
        <div className="mt-3 space-y-3 text-muted">
          {section.blocks.map((block, i) => {
            if (block.type === "paragraph") return <p key={i}><InlineText text={block.text!} /></p>;
            const List = block.type === "ordered" ? "ol" : "ul";
            return <List key={i} className={`space-y-2 pl-6 marker:text-accent ${block.type === "ordered" ? "list-decimal" : "list-disc"}`}>
              {block.items!.map(item => <li key={item}><InlineText text={item} /></li>)}
            </List>;
          })}
        </div>
      </section>
    ))}
  </article>;
}
