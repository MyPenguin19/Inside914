import Link from "next/link";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin/auth";
import { companyStage, DirectoryCompany, DIRECTORY_STAGE_LABELS, directoryQuery, directoryListingStatus, isDirectoryListed } from "@/lib/directory";
import { DirectoryProfileForm } from "@/components/admin/directory-profile-form";
import { DirectoryCreateForm } from "@/components/admin/directory-create-form";
import { PageHeader, LoadError, EmptyState, Pagination } from "@/components/admin/ui";
import { StatusBadge } from "@/components/ui/primitives";
import { TextField, SelectField } from "@/components/ui/field";
import { buttonClass } from "@/components/ui/button";

export default function AdminDirectoryPage({searchParams}:PageProps<"/admin/directory">) {
  return <div className="space-y-5">
    <PageHeader title="Business directory" description="Manage company details, website links and public listings. Contact information stays private."><Link href="/directory" className="text-sm underline underline-offset-4">View public directory</Link></PageHeader>
    <Companies searchParams={searchParams}/>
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
    <details className="rounded-xl border border-line bg-surface px-5 py-1">
      <summary className="min-h-11 py-3 text-sm font-semibold text-accent">Add company</summary>
      <div className="pb-4"><DirectoryCreateForm categories={categories.data}/></div>
    </details>
    <div className="rounded-2xl border border-line bg-surface">
      <form key={JSON.stringify([stage,query.q,query.category])} method="get" action="/admin/directory" role="search" aria-label="Search companies"
        className="grid items-end gap-3 p-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_auto]">
        <input type="hidden" name="stage" value={stage}/>
        <TextField id="q" label="Find a company or contact" defaultValue={query.q} maxLength={100}/>
        <SelectField id="category" label="Category" defaultValue={query.category}>
          <option value="">All categories</option>
          {categories.data.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
        </SelectField>
        <button type="submit" className={buttonClass("primary")}>Search</button>
      </form>
      <nav aria-label="Company status" className="admin-tabs border-t border-line px-3 py-2">
        {Object.entries(DIRECTORY_STAGE_LABELS).map(([value,label])=>(
          <Link key={value} href={`/admin/directory?stage=${value}`} aria-current={stage===value?"page":undefined}>
            {label} ({all.filter(c=>companyStage(c)===value).length})
          </Link>
        ))}
      </nav>
    </div>
    <details className="text-sm text-muted">
      <summary className="font-medium">How company status and public listings work</summary>
      <ul className="mt-3 grid gap-2">
        <li><strong>Preferred</strong> businesses have a paid, mailed reservation.</li>
        <li><strong>Awaiting campaign</strong> includes confirmed businesses awaiting payment or mailing.</li>
        <li><strong>Inactive history</strong> includes canceled reservations and companies without a campaign.</li>
      </ul>
      <p className="mt-3">You can list or hide an opted-in company in any view. This leaves its history and payment status unchanged.</p>
    </details>
    {rows.length === 0 ? (
      <EmptyState title="No companies in this view.">Companies are added when a real reservation is confirmed or through Add company. Change the filters or choose another status.</EmptyState>
    ) : (
      <div className="divide-y divide-line rounded-2xl border border-line bg-surface">
        {rows.slice((page-1)*pageSize,page*pageSize).map(company => (
          <article key={company.id} className="px-5 pt-4 pb-2">
            <div className="grid items-start gap-3 sm:grid-cols-[1fr_1fr_auto]">
              <div className="min-w-0">
                <h2 className="font-semibold">{company.business_name}</h2>
                <p className="mt-1 text-sm text-muted">{categoryNames.get(company.category_id)}</p>
              </div>
              <dl className="text-sm">
                <div><dt className="sr-only">Private contact</dt><dd>{company.contact_name}</dd></div>
                <div><dt className="sr-only">Email</dt><dd><a href={`mailto:${company.email}`} className="text-accent underline-offset-4 hover:underline">{company.email}</a></dd></div>
                <div><dt className="sr-only">Phone</dt><dd className="text-muted">{company.phone}</dd></div>
              </dl>
              <div><StatusBadge tone={isDirectoryListed(company)?"success":"neutral"}>{directoryListingStatus(company)}</StatusBadge></div>
            </div>
            <div className="mt-1 flex flex-wrap gap-x-6 text-sm">
              <details className="open:w-full">
                <summary className="min-h-11 py-3 font-medium">Reservations ({company.reservations.length})</summary>
                <ul className="space-y-3 rounded-lg bg-background p-3">
                  {company.reservations.map(r=><li key={r.id}>
                    <Link href={`/admin/advertisers/${r.id}`} className="text-accent underline underline-offset-4">{r.reference??r.area} · {r.area}</Link>
                    <p className="mt-1 text-xs text-muted">{r.campaign??"Campaign"} · {r.booking_status} · Invoice {r.invoice_status??"not sent"} · Campaign {r.campaign_status}</p>
                  </li>)}
                </ul>
              </details>
              <details className="open:w-full open:pb-3">
                <summary className="min-h-11 py-3 font-medium">Edit company and public listing</summary>
                <DirectoryProfileForm company={company} categories={categories.data}/>
              </details>
            </div>
          </article>
        ))}
      </div>
    )}
    <Pagination page={page} total={rows.length} pageSize={pageSize} href={pageHref}/>
  </>;
}
