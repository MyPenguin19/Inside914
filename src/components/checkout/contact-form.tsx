"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef } from "react";
import type { ContactFormState } from "@/app/(public)/actions/checkout";
import { BUSINESS_CATEGORIES, type ContactField } from "@/lib/checkout/contact";
import { checkoutMessage } from "@/lib/checkout/messages";
import { buttonClass } from "@/components/ui/button";
import { SelectField, TextField } from "@/components/ui/field";
import { Notice } from "@/components/ui/primitives";

type Props = {
  action: (state: ContactFormState, form: FormData) => Promise<ContactFormState>;
  initial: Record<ContactField, string>;
  lockedCategory?: string;
  hideCategory?: boolean;
  categories?: {id:string;name:string}[];
  onDone?: () => void; // for actions that finish without a server redirect (design preview)
  submitLabel?: string;
  directoryOptIn?: boolean;
  backHref?: string;
};

export function ContactForm({ action, initial, onDone, lockedCategory, hideCategory, categories, directoryOptIn, backHref, submitLabel = "Continue to save card" }: Props) {
  const [state, formAction, pending] = useActionState(action, { values: initial });
  useEffect(() => {
    if (state.done) onDone?.();
  }, [state.done, onDone]);
  const formRef=useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.errors) formRef.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus();
  }, [state.errors]);
  useEffect(()=>{
    // Only public business name/website are retained locally; no personal contact or card data.
    try { const saved=JSON.parse(sessionStorage.getItem("inside914-business-draft")??"{}");
      for(const name of ["businessName","website"]) { const field=formRef.current?.elements.namedItem(name);if(field instanceof HTMLInputElement&&!field.value&&typeof saved[name]==="string")field.value=saved[name]; }
    } catch { /* Storage may be unavailable. */ }
  },[]);
  const values = initial; // uncontrolled fields keep what the customer typed
  const errors = state.errors ?? {};

  // Submit via onSubmit (not <form action>) so React doesn't auto-reset the fields afterwards,
  // which could wipe a correction typed while the response was arriving.
  return (
    <form
      ref={formRef}
      onChange={()=>{try{const form=formRef.current;if(!form)return;const data=new FormData(form);sessionStorage.setItem("inside914-business-draft",JSON.stringify({businessName:data.get("businessName"),website:data.get("website")}));}catch{/* Optional convenience only. */}}}
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const data = new FormData(event.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      {state.message && (
        <Notice tone="danger" role="alert">
          {checkoutMessage(state.message)}{" "}
          {state.message !== "error" && (
            <Link href="/areas" className="font-medium underline">
              Choose a position
            </Link>
          )}
        </Notice>
      )}
      <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2 [&_input]:py-2.5 [&_select]:py-2.5">
        <ContactFields values={values} errors={errors} lockedCategory={lockedCategory} hideCategory={hideCategory} categories={categories} />
      </div>
      {directoryOptIn !== undefined && <div className="border-y border-line py-3">
        <label className="flex cursor-pointer items-start gap-3">
          {/* A refreshed server preference remounts this uncontrolled field after Back navigation. */}
          <input key={String(directoryOptIn)} type="checkbox" name="directoryOptIn" defaultChecked={directoryOptIn} className="mt-1 size-5 shrink-0 accent-accent" aria-describedby="directory-consent-details" />
          <span className="font-medium">List my business in the Westchester Business Directory for free</span>
        </label>
        <div id="directory-consent-details" className="ml-8 mt-1 space-y-1 text-sm text-muted">
          <p>Optional. Only your business name, category and website are public. Your contact name, email and phone stay private.</p>
          <details>
            <summary className="cursor-pointer text-accent">When will my listing appear?</summary>
            <p className="mt-1">We can publish it after payment and mailing, or with Inside914’s approval even if the postcard doesn’t fill or mail. It can stay up after the campaign. Contact us to update or remove it. <Link href="/directory" className="underline" target="_blank" rel="noopener">View the directory</Link></p>
          </details>
        </div>
      </div>}
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        {backHref && <Link href={backHref} className="content-link inline-flex min-h-11 items-center justify-center text-sm">Back to your selection</Link>}
        <button type="submit" disabled={pending} className={buttonClass("primary", "md", "disabled:cursor-wait")}>
          {pending ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}

// The business/contact fields on their own, so other forms (the design preview) can reuse them.
// Render inside a grid: two per row on wider screens, in reading order.
export function ContactFields({ values, errors, lockedCategory, hideCategory, categories }: { categories?: {id:string;name:string}[]; hideCategory?: boolean; lockedCategory?: string; values: Record<string, string>; errors: Partial<Record<ContactField, string>> }) {
  const field = (name: ContactField) => ({ id: name, defaultValue: values[name], error: errors[name] });
  return (
    <>
      <TextField {...field("businessName")} label="Business name" autoComplete="organization" required />
      <TextField {...field("contactName")} label="Your name" autoComplete="name" required />
      <TextField
        {...field("email")}
        label="Email"
        type="email"
        autoComplete="email"
        inputMode="email"
        required
        hint="We’ll send your confirmation here."
      />
      <TextField {...field("phone")} label="Phone" type="tel" autoComplete="tel" inputMode="tel" required />
      <TextField {...field("website")} label="Website" autoComplete="url" inputMode="url" optional />
      {/* Restore a newly saved category on Back navigation; validation renders keep local edits. */}
      {!hideCategory && (lockedCategory ? <TextField id="category-display" label="Business category" value={lockedCategory} readOnly /> : <SelectField key={values.category} {...field("category")} label="Type of business" required={!!categories} optional={!categories} hint={categories ? "One business per category on each postcard." : undefined}>
        <option value="">Choose one</option>
        {(categories ?? BUSINESS_CATEGORIES.map(name=>({id:name,name}))).map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </SelectField>)}
    </>
  );
}
