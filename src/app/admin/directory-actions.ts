"use server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin/auth";
import { DirectoryProfileInput } from "@/lib/directory";
import type { ActionResult } from "./admin-actions";

export async function saveDirectoryProfile(_previous:ActionResult,form:FormData):Promise<ActionResult> {
  const {supabase}=await requireAdmin();
  const parsed=DirectoryProfileInput.safeParse({...Object.fromEntries(form),enabled:form.get("enabled")==="on",consent:form.get("consent")==="on"});
  if(!parsed.success)return {message:parsed.error.issues[0]?.message??"Review the company details."};
  const p=parsed.data;
  const {error}=await supabase.rpc("admin_save_directory_profile",{p_id:p.id,p_business_name:p.businessName,p_description:p.description,p_website:p.website,p_category_id:p.categoryId,p_enabled:p.enabled,p_consent:p.consent,p_note:p.note});
  if(error)return {message:"Could not save the company. Refresh and review the details."};
  revalidatePath("/directory");revalidatePath("/admin/directory");
  return {ok:true,message:"Company updated. Public listing still requires verified payment, mailing and consent. Reservation history is unchanged."};
}
