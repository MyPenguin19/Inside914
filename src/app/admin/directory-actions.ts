"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/auth";
import { DirectoryCreateInput, DirectoryProfileInput } from "@/lib/directory";
import type { ActionResult } from "./admin-actions";

export async function createDirectoryCompany(_previous:ActionResult,form:FormData):Promise<ActionResult> {
  const {supabase}=await requireAdmin();
  const parsed=DirectoryCreateInput.safeParse({...Object.fromEntries(form),consent:form.get("consent")==="on"});
  if(!parsed.success)return {message:parsed.error.issues[0]?.message??"Review the company details."};
  const p=parsed.data;
  const {error}=await supabase.rpc("admin_add_directory_company",{p_business_name:p.businessName,p_description:p.description,p_website:p.website,p_category_id:p.categoryId,p_contact_name:p.contactName,p_email:p.email,p_phone:p.phone,p_consent:p.consent,p_note:p.note});
  if(error)return {message:error.message.includes("directory_company_exists")?"This company already exists. Find it in the company lists to manage its visibility.":"Could not add the company. Review the details and try again."};
  revalidatePath("/directory");revalidatePath("/admin/directory");
  redirect("/admin/directory?stage=inactive");
}

export async function saveDirectoryProfile(_previous:ActionResult,form:FormData):Promise<ActionResult> {
  const {supabase}=await requireAdmin();
  const parsed=DirectoryProfileInput.safeParse({...Object.fromEntries(form),consent:form.get("consent")==="on"});
  if(!parsed.success)return {message:parsed.error.issues[0]?.message??"Review the company details."};
  const p=parsed.data;
  const {error}=await supabase.rpc("admin_save_directory_listing",{p_id:p.id,p_business_name:p.businessName,p_description:p.description,p_website:p.website,p_category_id:p.categoryId,p_visibility:p.visibility,p_consent:p.consent,p_note:p.note});
  if(error)return {message:"Could not save the company. Refresh and review the details."};
  revalidatePath("/directory");revalidatePath("/admin/directory");
  const visibility=p.visibility==="hidden"?"Company hidden from the directory.":p.visibility==="listed"?"Company listed in the directory.":"Automatic listing restored: consent, payment and mailing are required.";
  return {ok:true,message:`${visibility} Contact history and payment status are unchanged.`};
}
