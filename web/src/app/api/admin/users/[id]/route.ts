import { requireAdminUser } from "@/lib/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { setUserRole, setUserSubscriptionPlan } from "@/lib/db/store";
import type { PlanId } from "@/lib/db/types";

const VALID_PLANS = new Set<PlanId>(["free", "pro", "premium"]);

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminUser(req);
    const { id } = await context.params;
    const body = (await req.json()) as { planId?: string; role?: string };

    if (body.planId) {
      if (!VALID_PLANS.has(body.planId as PlanId)) {
        return jsonError("Invalid plan ID.", 400);
      }
      setUserSubscriptionPlan(id, body.planId as PlanId);
    }

    if (body.role) {
      if (body.role !== "user" && body.role !== "admin") {
        return jsonError("Invalid role.", 400);
      }
      const updated = setUserRole(id, body.role);
      if (!updated) {
        return jsonError("User not found.", 404);
      }
    }

    return jsonOk({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
