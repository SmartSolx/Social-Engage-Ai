import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { jsonError, jsonOk } from "@/lib/api-utils";
import { verifyToken } from "@/lib/crypto";
import {
  completePaymentTransaction,
  getPaymentTransactionByTranId,
  updatePaymentTransactionStatus,
} from "@/lib/db/store";
import { getAppBaseUrl } from "@/lib/oauth";

function verifyStripeSignature(
  rawBody: string,
  sigHeader: string,
  secret: string
): boolean {
  const parts = Object.fromEntries(
    sigHeader.split(",").map((kv) => {
      const [k, v] = kv.split("=");
      return [k?.trim(), v?.trim()];
    })
  );
  const timestamp = parts.t;
  const v1 = parts.v1;
  if (!timestamp || !v1) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const expected = crypto
    .createHmac("sha256", secret)
    .update(signedPayload)
    .digest("hex");

  const a = Buffer.from(v1);
  const b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function validateSslCommerzTransaction(valId: string): Promise<boolean> {
  const storeId = (process.env.SSLCOMMERZ_STORE_ID || "").trim();
  const storePass = (process.env.SSLCOMMERZ_STORE_PASS || "").trim();
  if (!storeId || !storePass || !valId) return false;

  const isSandbox = process.env.SSLCOMMERZ_SANDBOX !== "false";
  const validatorUrl = isSandbox
    ? "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php"
    : "https://securepay.sslcommerz.com/validator/api/validationserverAPI.php";

  const u = new URL(validatorUrl);
  u.searchParams.set("val_id", valId);
  u.searchParams.set("store_id", storeId);
  u.searchParams.set("store_passwd", storePass);
  u.searchParams.set("format", "json");

  const res = await fetch(u.toString());
  if (!res.ok) return false;
  const data = (await res.json().catch(() => ({}))) as { status?: string };
  return data.status === "VALID" || data.status === "VALIDATED";
}

export async function POST(req: Request) {
  const baseUrl = getAppBaseUrl(req);
  const url = new URL(req.url);
  const gatewayParam = url.searchParams.get("gateway");
  const statusParam = url.searchParams.get("status");
  const contentType = req.headers.get("content-type") || "";

  // 1. Stripe Webhook
  const stripeSig = req.headers.get("stripe-signature");
  if (stripeSig) {
    const webhookSecret = (process.env.STRIPE_WEBHOOK_SECRET || "").trim();
    const rawBody = await req.text();
    if (!webhookSecret || !verifyStripeSignature(rawBody, stripeSig, webhookSecret)) {
      return jsonError("Invalid Stripe webhook signature.", 400);
    }

    const event = JSON.parse(rawBody) as {
      type?: string;
      data?: { object?: { metadata?: { tranId?: string }; id?: string } };
    };
    if (event.type === "checkout.session.completed") {
      const tranId = event.data?.object?.metadata?.tranId;
      if (tranId) {
        completePaymentTransaction(tranId, event.data?.object?.id);
      }
    }
    return jsonOk({ received: true });
  }

  // 2. SSLCommerz Form Callback / IPN
  if (gatewayParam === "sslcommerz" || contentType.includes("application/x-www-form-urlencoded")) {
    const formText = await req.text();
    const form = new URLSearchParams(formText);
    const tranId = form.get("tran_id") || "";
    const valId = form.get("val_id") || "";
    const sslStatus = form.get("status") || statusParam || "";

    const existing = getPaymentTransactionByTranId(tranId);
    if (!existing) {
      return NextResponse.redirect(`${baseUrl}/dashboard/checkout?status=failed`);
    }

    if (sslStatus === "VALID" || statusParam === "success" || statusParam === "ipn") {
      const isValid = await validateSslCommerzTransaction(valId);
      if (isValid) {
        completePaymentTransaction(tranId, valId);
        if (statusParam === "ipn") {
          return jsonOk({ ok: true, status: "paid" });
        }
        return NextResponse.redirect(
          `${baseUrl}/dashboard/checkout?plan=${existing.planId}&tranId=${encodeURIComponent(tranId)}&status=success`
        );
      }
    }

    updatePaymentTransactionStatus(
      tranId,
      statusParam === "canceled" ? "canceled" : "failed"
    );
    if (statusParam === "ipn") {
      return jsonOk({ ok: false, status: "failed" });
    }
    return NextResponse.redirect(
      `${baseUrl}/dashboard/checkout?plan=${existing.planId}&tranId=${encodeURIComponent(tranId)}&status=${statusParam === "canceled" ? "canceled" : "failed"}`
    );
  }

  // 3. Signed Sandbox Webhook Callback (for zero-budget local/staging testing)
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid webhook payload.", 400);
  }

  const sandboxToken = typeof body.sandboxToken === "string" ? body.sandboxToken : "";
  const tranId = typeof body.tranId === "string" ? body.tranId : "";
  const action = body.action === "cancel" ? "cancel" : "confirm";

  const verified = verifyToken(sandboxToken);
  if (!verified || verified.sub !== tranId) {
    return jsonError("Invalid or expired payment verification token.", 401);
  }

  const tx = getPaymentTransactionByTranId(tranId);
  if (!tx) {
    return jsonError("Transaction not found.", 404);
  }

  if (action === "cancel") {
    const updated = updatePaymentTransactionStatus(tranId, "canceled");
    return jsonOk({ ok: true, transaction: updated });
  }

  const completed = completePaymentTransaction(tranId, `SANDBOX-${Date.now()}`);
  if (!completed) {
    return jsonError("Could not complete transaction.", 500);
  }

  return jsonOk({
    ok: true,
    transaction: completed.transaction,
    subscription: completed.subscription,
  });
}
