import { requireAdminUser } from "@/lib/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { updateSubscriptionPlan } from "@/lib/db/store";
import type { PlanId } from "@/lib/db/types";

const VALID_PLANS = new Set<PlanId>(["free", "pro", "premium"]);

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminUser(req);
    const { id } = await context.params;
    if (!VALID_PLANS.has(id as PlanId)) {
      return jsonError("Invalid plan ID.", 400);
    }

    const body = (await req.json()) as {
      generationLimit?: number;
      price?: number;
      isActive?: boolean;
    };

    const updates: Parameters<typeof updateSubscriptionPlan>[1] = {};
    if (typeof body.generationLimit === "number" && body.generationLimit > 0) {
      updates.generationLimit = Math.floor(body.generationLimit);
    }
    if (typeof body.price === "number" && body.price >= 0) {
      updates.price = Number(body.price.toFixed(2));
    }
    if (typeof body.isActive === "boolean") {
      updates.isActive = body.isActive;
    }

    const updated = updateSubscriptionPlan(id as PlanId, updates);
    if (!updated) {
      return jsonError("Plan not found.", 404);
    }

    return jsonOk({ ok: true, plan: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
