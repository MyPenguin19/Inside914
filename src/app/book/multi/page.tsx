import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CategoryCheckout } from "@/components/booking/category-checkout";
export default async function Page({searchParams}:{searchParams:Promise<{invite?:string}>}) {
  const checkout = await CategoryCheckout({ searchParams });
  return (
    <>
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="page-width public-page flex-1">
        <div className="mx-auto max-w-5xl">{checkout}</div>
      </main>
      <SiteFooter />
    </>
  );
}
