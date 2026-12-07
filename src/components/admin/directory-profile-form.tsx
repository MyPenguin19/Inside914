"use client";
import { useActionState } from "react";
import { saveDirectoryProfile } from "@/app/admin/directory-actions";
import type { DirectoryCompany } from "@/lib/directory";
import { TextField, SelectField } from "@/components/ui/field";
import { buttonClass } from "@/components/ui/button";
import { Notice } from "@/components/ui/primitives";

export function DirectoryProfileForm({company,categories}:{company:DirectoryCompany;categories:{id:string;name:string}[]}) {
  const [state,action,pending]=useActionState(saveDirectoryProfile,{});
  return <form action={action} className="mt-5 space-y-4">
    <input type="hidden" name="id" value={company.id}/>
    <TextField id={`name-${company.id}`} name="businessName" label="Public business name" defaultValue={company.business_name} maxLength={120} required/>
    <SelectField id={`category-${company.id}`} name="categoryId" label="Directory category" defaultValue={company.category_id}>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</SelectField>
    <TextField id={`website-${company.id}`} name="website" label="Business website or referral link" defaultValue={company.website??""} maxLength={2000} hint="Public http or https URL. Advertising links are marked sponsored." optional/>
    <TextField id={`description-${company.id}`} name="description" label="Public description" defaultValue={company.description} maxLength={600} optional/>
    <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="consent" defaultChecked={!!company.opted_in_at} className="size-5 accent-accent"/>The company agreed to publish its name, category and website.</label>
    <label className="flex min-h-11 items-center gap-3"><input type="checkbox" name="enabled" defaultChecked={company.listing_enabled} className="size-5 accent-accent"/>Allow public listing when eligible</label>
    <p className="text-sm text-muted">Uncheck to remove the company from the public directory; check to add it back after payment and mailing. Contact details and reservation history remain private.</p>
    <TextField id={`note-${company.id}`} name="note" label="Change note" maxLength={1000} required/>
    {state.message&&<Notice tone={state.ok?"success":"danger"} role="status">{state.message}</Notice>}
    <button type="submit" disabled={pending} className={buttonClass("primary")}>{pending?"Saving…":"Save company"}</button>
  </form>;
}
