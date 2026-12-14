import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ReservationAccess } from "@/components/checkout/reservation-access";
export const metadata={title:"Open reservation · Inside914",robots:{index:false,follow:false},referrer:"no-referrer" as const};

export default function Page() {
  return <>
    <SiteHeader />
    <main id="main-content" tabIndex={-1} className="page-width public-page flex-1">
      <div className="mx-auto max-w-lg">
        <ReservationAccess />
      </div>
    </main>
    <SiteFooter />
  </>;
}
