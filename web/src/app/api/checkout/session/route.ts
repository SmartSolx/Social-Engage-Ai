import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { signToken } from "@/lib/crypto";
import {
  createPaymentTransaction,
  getSubscriptionPlans,
  setUserSubscriptionPlan,
} from "@/lib/db/store";
import { getAppBaseUrl } from "@/lib/oauth";
import type { PaymentGatewayId, PaymentMethodId, PlanId } from "@/lib/db/types";

const VALID_PLANS = new Set<PlanId>(["free", "pro", "premium"]);
const VALID_METHODS = new Set<PaymentMethodId>([
  "visa",
  "mastercard",
  "bkash",
  "nagad",
  "rocket",
]);

function isMfsMethod(method: PaymentMethodId): boolean {
  return method === "bkash" || method === "nagad" || method === "rocket";
}

export async function POST(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const body = (await req.json()) as {
      planId?: string;
      paymentMethod?: string;
    };

    const planId = body.planId as PlanId;
    const paymentMethod = (body.paymentMethod || "visa") as PaymentMethodId;

    if (!VALID_PLANS.has(planId)) {
      return jsonError("Invalid subscription plan.", 400);
    }
    if (!VALID_METHODS.has(paymentMethod)) {
      return jsonError("Unsupported payment method.", 400);
    }

    if (planId === "free") {
      const subscription = setUserSubscriptionPlan(ctx.user.id, "free");
      return jsonOk({ ok: true, mode: "free", subscription });
    }

    const plans = getSubscriptionPlans();
    const plan = plans.find((p) => p.id === planId);
    if (!plan) {
      return jsonError("Selected plan is not available.", 404);
    }

    const baseUrl = getAppBaseUrl(req);
    const sslStoreId = (process.env.SSLCOMMERZ_STORE_ID || "").trim();
    const sslStorePass = (process.env.SSLCOMMERZ_STORE_PASS || "").trim();
    const stripeKey = (process.env.STRIPE_SECRET_KEY || "").trim();

    let gateway: PaymentGatewayId = "sandbox";
    if (!isMfsMethod(paymentMethod) && stripeKey) {
      gateway = "stripe";
    } else if (sslStoreId && sslStorePass) {
      gateway = "sslcommerz";
    }

    const tx = createPaymentTransaction({
      userId: ctx.user.id,
      planId: plan.id,
      amount: plan.price,
      paymentMethod,
      gateway,
    });

    // 1. Stripe Checkout (Visa / Mastercard)
    if (gateway === "stripe" && stripeKey) {
      const params = new URLSearchParams({
        mode: "payment",
        "line_items[0][price_data][currency]": "usd",
        "line_items[0][price_data][product_data][name]": `Social Engage AI — ${plan.name} Plan (Monthly)`,
        "line_items[0][price_data][unit_amount]": String(Math.round(plan.price * 100)),
        "line_items[0][quantity]": "1",
        success_url: `${baseUrl}/dashboard/checkout?plan=${plan.id}&tranId=${encodeURIComponent(tx.tranId)}&status=success`,
        cancel_url: `${baseUrl}/dashboard/checkout?plan=${plan.id}&tranId=${encodeURIComponent(tx.tranId)}&status=canceled`,
        client_reference_id: tx.tranId,
        customer_email: ctx.user.email || "",
        "metadata[tranId]": tx.tranId,
        "metadata[userId]": ctx.user.id,
        "metadata[planId]": plan.id,
      });

      const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: params.toString(),
      });
      const stripeData = (await stripeRes.json().catch(() => ({}))) as {
        url?: string;
        error?: { message?: string };
      };
      if (!stripeRes.ok || !stripeData.url) {
        return jsonError(
          stripeData.error?.message || "Failed to initialize Stripe checkout session.",
          502
        );
      }

      return jsonOk({
        ok: true,
        mode: "redirect",
        gateway: "stripe",
        tranId: tx.tranId,
        gatewayUrl: stripeData.url,
      });
    }

    // 2. SSLCommerz (Visa / Mastercard / bKash / Nagad / Rocket)
    if (gateway === "sslcommerz" && sslStoreId && sslStorePass) {
      const isSandbox = process.env.SSLCOMMERZ_SANDBOX !== "false";
      const sslEndpoint = isSandbox
        ? "https://sandbox.sslcommerz.com/gwprocess/v4/api.php"
        : "https://securepay.sslcommerz.com/gwprocess/v4/api.php";

      const form = new URLSearchParams({
        store_id: sslStoreId,
        store_passwd: sslStorePass,
        total_amount: plan.price.toFixed(2),
        currency: "USD",
        tran_id: tx.tranId,
        success_url: `${baseUrl}/api/webhooks/payment?gateway=sslcommerz&status=success`,
        fail_url: `${baseUrl}/api/webhooks/payment?gateway=sslcommerz&status=failed`,
        cancel_url: `${baseUrl}/api/webhooks/payment?gateway=sslcommerz&status=canceled`,
        ipn_url: `${baseUrl}/api/webhooks/payment?gateway=sslcommerz&status=ipn`,
        product_name: `Social Engage AI ${plan.name} Plan`,
        product_category: "SaaS Subscription",
        product_profile: "non-physical-goods",
        cus_name: ctx.user.fullName || "Social Engage AI User",
        cus_email: ctx.user.email || "billing@smartsolx.com",
        cus_add1: "Online",
        cus_city: "Dhaka",
        cus_country: "Bangladesh",
        cus_phone: "01700000000",
        shipping_method: "NO",
        multi_card_name: paymentMethod,
      });

      const sslRes = await fetch(sslEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: form.toString(),
      });
      const sslData = (await sslRes.json().catch(() => ({}))) as {
        status?: string;
        GatewayPageURL?: string;
        failedreason?: string;
      };
      if (!sslRes.ok || sslData.status !== "SUCCESS" || !sslData.GatewayPageURL) {
        return jsonError(
          sslData.failedreason || "Failed to initialize SSLCommerz payment session.",
          502
        );
      }

      return jsonOk({
        ok: true,
        mode: "redirect",
        gateway: "sslcommerz",
        tranId: tx.tranId,
        gatewayUrl: sslData.GatewayPageURL,
      });
    }

    // 3. Modular Sandbox Mode (when no live SSLCommerz/Stripe keys are configured)
    const sandboxSig = signToken(
      { sub: tx.tranId, type: "session", role: "user" },
      900
    );

    return jsonOk({
      ok: true,
      mode: "sandbox",
      gateway: "sandbox",
      tranId: tx.tranId,
      sandboxToken: sandboxSig,
      transaction: tx,
      note: "No live SSLCOMMERZ_STORE_ID or STRIPE_SECRET_KEY configured. Running in signed sandbox callback mode.",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
