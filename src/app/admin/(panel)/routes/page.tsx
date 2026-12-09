import { RoutePlanner } from "@/components/admin/routes/route-planner";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/auth";

export default function RoutesPage() {
  return <div className="flex min-w-0 flex-col gap-6">
    <PageHeader title="Route planner" description="Explore mailing routes whenever you need them. No campaign setup required." />
    <RouteTool />
  </div>;
}

async function RouteTool() {
  await requireAdmin();
  return <RoutePlanner />;
}
