"use client";
import { useActionState } from "react";
import { createDirectoryCompany } from "@/app/admin/directory-actions";
import { TextField, SelectField } from "@/components/ui/field";
import { buttonClass } from "@/components/ui/button";
import { Notice } from "@/components/ui/primitives";

export function DirectoryCreateForm({categories}:{categories:{id:string;name:string}[]}) {
  const [state,action,pending]=useActionState(createDirectoryCompany,{});
  return <form action={action} className="mt-4 space-y-4">
    <p className="text-sm text-muted">Add an opted-in company directly to the directory. This creates no reservation, campaign or invoice. Contact details stay private.</p>
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField id="new-company-name" name="businessName" label="Public business name" maxLength={120} required/>
      <SelectField id="new-company-category" name="categoryId" label="Directory category" defaultValue="" required><option value="" disabled>Choose a category</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</SelectField>
      <TextField id="new-company-website" name="website" label="Business website or referral link" maxLength={2000} hint="Public http or https URL." optional/>
      <TextField id="new-company-description" name="description" label="Public description" maxLength={600} optional/>
      <TextField id="new-company-contact" name="contactName" label="Private contact name" maxLength={120} optional/>
      <TextField id="new-company-email" name="email" label="Private contact email" type="email" maxLength={254} required/>
      <TextField id="new-company-phone" name="phone" label="Private contact phone" type="tel" maxLength={40} optional/>
    </div>
    <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="consent" required className="size-5 accent-accent"/>The company agreed to publish its name, category and website.</label>
    <TextField id="new-company-note" name="note" label="Change note" maxLength={1000} required/>
    {state.message&&<Notice tone="danger" role="alert">{state.message}</Notice>}
    <button type="submit" disabled={pending} className={buttonClass("primary")}>{pending?"Adding…":"Add to directory"}</button>
  </form>;
}
