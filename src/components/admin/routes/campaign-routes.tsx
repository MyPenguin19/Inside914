import { requireAdmin } from "@/lib/admin/auth";
import { routePlanSchema } from "@/lib/carrier-routes/model";
import { LoadError } from "@/components/admin/ui";
import { RoutePlanner } from "./route-planner";

export async function CampaignRoutes({ editionId, targetQuantity, readOnly }: { editionId: string; targetQuantity: number | null; readOnly: boolean }) {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("campaign_route_plans").select("routes,revision,updated_at").eq("edition_id", editionId).maybeSingle();
  const routes = routePlanSchema.safeParse(data?.routes ?? []);
  if (error || !routes.success) return <LoadError what="the saved route plan" />;
  return <RoutePlanner key={editionId} editionId={editionId} initialRoutes={routes.data} initialRevision={data?.revision ?? 0} targetQuantity={targetQuantity} readOnly={readOnly} />;
}
