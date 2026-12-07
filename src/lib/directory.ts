import { z } from "zod";
import { normalizeWebsite } from "./checkout/contact";
import type { Database } from "./supabase/database.types";

export function directoryQuery(params: Record<string,string|string[]|undefined>) {
  const text=(key:string)=>typeof params[key]==="string"?params[key].trim().slice(0,100):"";
  const page=Number(text("page"));
  return {q:text("q"),category:text("category"),area:text("area"),page:Number.isSafeInteger(page)&&page>0?Math.min(page,10000):1};
}
export function filterDirectory(entries:Database["public"]["Functions"]["public_directory_entries"]["Returns"],query:ReturnType<typeof directoryQuery>) {
  return entries.filter(entry=>(!query.category||entry.category_id===query.category)&&(!query.area||entry.areas.includes(query.area))&&[entry.business_name,entry.category_name,entry.description].join(" ").toLowerCase().includes(query.q.toLowerCase()));
}

const Reservation = z.object({id:z.uuid(),reference:z.string().nullable(),campaign:z.string().nullable(),area:z.string(),booking_status:z.string(),campaign_status:z.string(),invoice_status:z.string().nullable()});
export const DirectoryCompany = z.object({
  id:z.uuid(),business_name:z.string(),description:z.string(),website:z.string().nullable(),
  category_id:z.string(),contact_name:z.string(),email:z.string(),phone:z.string(),
  opted_in_at:z.string().nullable(),listing_enabled:z.boolean(),listing_override:z.boolean().default(false),qualified_count:z.number(),
  reservations:z.array(Reservation),
});
export type DirectoryCompany = z.infer<typeof DirectoryCompany>;

export function directoryVisibility(company:DirectoryCompany) {
  return !company.listing_enabled?"hidden":company.listing_override?"listed":"automatic";
}
export function directoryListingStatus(company:DirectoryCompany) {
  if(!company.listing_enabled)return "Hidden";
  if(!company.opted_in_at)return "No directory consent";
  if(company.listing_override)return "Listed manually";
  return company.qualified_count>0?"Listed publicly":"Not public yet";
}
export function isDirectoryListed(company:DirectoryCompany) {
  return company.listing_enabled && !!company.opted_in_at && (company.listing_override || company.qualified_count>0);
}

export function companyStage(company:DirectoryCompany) {
  if(company.qualified_count>0)return "preferred";
  return company.reservations.some(r=>!['pending','released','cancelled'].includes(r.booking_status)&&r.campaign_status!=="cancelled"&&!['void','refunded'].includes(r.invoice_status??"")) ? "awaiting" : "inactive";
}
export const DIRECTORY_STAGE_LABELS = {preferred:"Preferred businesses",awaiting:"Awaiting campaign",inactive:"Inactive history"} as const;

export function safeDirectoryWebsite(value:string) {
  if(!value.trim())return "";
  if(/[\s<>]/.test(value.trim()))return null;
  const normalized=normalizeWebsite(value.trim());
  return normalized && /^https?:\/\/[A-Za-z0-9][A-Za-z0-9.-]+\.[A-Za-z]{2,63}(:[0-9]{1,5})?([/?#][^\s<>]*)?$/.test(normalized) ? normalized : null;
}
const DirectoryPublicFields=z.object({
  businessName:z.string().trim().min(1).max(120),description:z.string().trim().max(600),
  website:z.string().trim().max(2000).transform((value,ctx)=>{const url=safeDirectoryWebsite(value);if(url===null)ctx.addIssue({code:"custom",message:"Enter a public http or https business website without embedded login details."});return url??"";}),
  categoryId:z.string().min(1).max(80),note:z.string().trim().min(1,"Add a note for the history.").max(1000),
});
export const DirectoryCreateInput=DirectoryPublicFields.extend({
  contactName:z.string().trim().max(120),email:z.email().max(254),phone:z.string().trim().max(40),
  consent:z.literal(true,{error:"Confirm that the company agreed to a public listing."}),
});
export const DirectoryProfileInput=DirectoryPublicFields.extend({
  id:z.uuid(),visibility:z.enum(["automatic","listed","hidden"]),consent:z.boolean(),
}).refine(value=>value.visibility!=="listed" || value.consent,{path:["consent"],message:"The company must agree to a public listing before you can list it manually."});
