import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { companyStage, DirectoryCompany, DIRECTORY_STAGE_LABELS, directoryQuery, directoryListingStatus, isDirectoryListed } from "@/lib/directory";
import { DirectoryProfileForm } from "@/components/admin/directory-profile-form";
import { DirectoryCreateForm } from "@/components/admin/directory-create-form";
import { PageHeader, PanelSkeleton, LoadError, EmptyState, Pagination } from "@/components/admin/ui";
import { Card, StatusBadge } from "@/components/ui/primitives";
import { TextField, SelectField } from "@/components/ui/field";
import { buttonClass } from "@/components/ui/button";

export default function AdminDirectoryPage({searchParams}:PageProps<"/admin/directory">) {
  return <div className="space-y-6">
    <PageHeader title="Business directory" description="Manage company details, website links and public listings. Contact information stays private."><Link href="/directory" className="text-sm underline underline-offset-4">View public directory</Link></PageHeader>
    <Suspense fallback={<PanelSkeleton/>}><Companies searchParams={searchParams}/></Suspense>
  </div>;
}

async function Companies({searchParams}:{searchParams:PageProps<"/admin/directory">["searchParams"]}) {
  const {supabase}=await requireAdmin();
  const params=await searchParams;
  const query=directoryQuery(params);
  const stage=typeof params.stage==="string" && Object.hasOwn(DIRECTORY_STAGE_LABELS,params.stage)?params.stage as keyof typeof DIRECTORY_STAGE_LABELS:"preferred";
  const [companies,categories]=await Promise.all([
    supabase.rpc("admin_directory_companies"),
    supabase.from("advertising_categories").select("id,name").order("name"),
  ]);
  const parsed=z.array(DirectoryCompany).safeParse(companies.data);
  if(companies.error || categories.error || !categories.data || !parsed.success)return <LoadError what="companies"/>;
  const all=parsed.data;
  const categoryNames=new Map(categories.data.map(c=>[c.id,c.name]));
  const rows=all.filter(c=>companyStage(c)===stage && (!query.category || c.category_id===query.category) && [c.business_name,c.email,c.contact_name,c.phone,categoryNames.get(c.category_id)].join(" ").toLowerCase().includes(query.q.toLowerCase()));
  const pageSize=12,page=Math.min(query.page,Math.max(1,Math.ceil(rows.length/pageSize)));
  const pageHref=(p:number)=>`/admin/directory?${new URLSearchParams({stage,q:query.q,category:query.category,page:String(p)})}`;
  return <>
    <Card><details><summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">Add company</summary><DirectoryCreateForm categories={categories.data}/></details></Card>
    <nav aria-label="Company status" className="flex flex-wrap gap-2">{Object.entries(DIRECTORY_STAGE_LABELS).map(([value,label])=><Link key={value} href={`/admin/directory?stage=${value}`} aria-current={stage===value?"page":undefined} className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm ${stage===value?"border-foreground bg-foreground text-background":"border-line bg-surface"}`}>{label} ({all.filter(c=>companyStage(c)===value).length})</Link>)}</nav>
    <p className="text-sm leading-relaxed text-muted">Preferred businesses have a paid, mailed reservation. Awaiting campaign keeps confirmed businesses available for follow-up before payment and mailing. Inactive history retains canceled reservations and companies without a campaign. Directory visibility is separate: you can manually list or hide any opted-in company in any of these views without changing its history or payment status.</p>
    <form key={JSON.stringify([stage,query.q,query.category])} method="get" action="/admin/directory" role="search" aria-label="Search companies" className="grid items-end gap-4 sm:grid-cols-[2fr_1fr_auto]">
      <input type="hidden" name="stage" value={stage}/>
      <TextField id="q" label="Find a company or contact" defaultValue={query.q} maxLength={100}/>
      <SelectField id="category" label="Category" defaultValue={query.category}><option value="">All categories</option>{categories.data.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</SelectField>
      <button type="submit" className={buttonClass("secondary")}>Search</button>
    </form>
    {rows.length===0?<EmptyState title="No companies in this view.">Companies are added when a real reservation is confirmed or through Add company. Change the filters or choose another status.</EmptyState>:<div className="grid gap-5 xl:grid-cols-2">{rows.slice((page-1)*pageSize,page*pageSize).map(company=><Card key={company.id}>
      <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><h2 className="break-words font-display text-2xl font-medium">{company.business_name}</h2><p className="mt-1 text-sm text-muted">{categoryNames.get(company.category_id)}</p></div><StatusBadge tone={isDirectoryListed(company)?"success":"neutral"}>{directoryListingStatus(company)}</StatusBadge></div>
      <dl className="mt-5 space-y-2 text-sm"><div><dt className="text-xs text-muted">Private contact</dt><dd>{company.contact_name}</dd></div><div><dt className="sr-only">Email</dt><dd className="break-all"><a href={`mailto:${company.email}`} className="underline underline-offset-4">{company.email}</a></dd></div><div><dt className="sr-only">Phone</dt><dd>{company.phone}</dd></div></dl>
      <details className="mt-5 border-t border-line"><summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">Reservations ({company.reservations.length})</summary><ul className="space-y-3 text-sm">{company.reservations.map(r=><li key={r.id}><Link href={`/admin/advertisers/${r.id}`} className="underline underline-offset-4">{r.reference??r.area} · {r.area}</Link><p className="mt-1 text-xs text-muted">{r.campaign??"Campaign"} · {r.booking_status} · Invoice: {r.invoice_status??"not sent"} · Campaign: {r.campaign_status}</p></li>)}</ul></details>
      <details className="mt-3 border-t border-line"><summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">Edit company and public listing</summary><DirectoryProfileForm company={company} categories={categories.data}/></details>
    </Card>)}</div>}
    <Pagination page={page} total={rows.length} pageSize={pageSize} href={pageHref}/>
  </>;
}
