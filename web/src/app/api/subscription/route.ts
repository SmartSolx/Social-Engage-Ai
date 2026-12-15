import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import {
  getSubscriptionPlans,
  getUserSubscription,
  getUserUsageSummary,
  setUserSubscriptionPlan,
} from "@/lib/db/store";
import type { PlanId } from "@/lib/db/types";

const VALID_PLANS = new Set<PlanId>(["free", "pro", "premium"]);

export async function GET(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const plans = getSubscriptionPlans();
    const subscription = getUserSubscription(ctx.user.id);
    const usage = getUserUsageSummary(ctx.user.id);
    return jsonOk({ ok: true, plans, subscription, usage });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const body = (await req.json()) as { planId?: string };
    const planId = body.planId as PlanId;
    if (!VALID_PLANS.has(planId)) {
      return jsonError("Invalid subscription plan.", 400);
    }

    // Modular billing hook: in production with a payment gateway, paid upgrades
    // would redirect to a checkout session and update via verified webhook.
    // For the zero-budget MVP, switching plans updates entitlements directly for testing.
    const subscription = setUserSubscriptionPlan(ctx.user.id, planId);
    const usage = getUserUsageSummary(ctx.user.id);

    return jsonOk({
      ok: true,
      subscription,
      usage,
      note: "Plan updated. Payment gateway integration is modular and ready for Stripe/Paddle/LemonSqueezy.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
