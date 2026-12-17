"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  CreditCard,
  Lock,
  ShieldCheck,
  Smartphone,
  XCircle,
} from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import type { PaymentMethodId, PlanId, SubscriptionPlan } from "@/lib/db/types";

const PAYMENT_METHODS: Array<{
  id: PaymentMethodId;
  label: string;
  category: "Card" | "MFS";
  subtitle: string;
}> = [
  { id: "visa", label: "Visa", category: "Card", subtitle: "Credit / Debit Card" },
  { id: "mastercard", label: "Mastercard", category: "Card", subtitle: "Credit / Debit Card" },
  { id: "bkash", label: "bKash", category: "MFS", subtitle: "Mobile Financial Service" },
  { id: "nagad", label: "Nagad", category: "MFS", subtitle: "Mobile Financial Service" },
  { id: "rocket", label: "Rocket", category: "MFS", subtitle: "DBBL Mobile Banking" },
];

function CheckoutContent() {
  const searchParams = useSearchParams();
  const requestedPlan = (searchParams.get("plan") || "pro") as PlanId;
  const queryTranId = searchParams.get("tranId") || "";
  const queryStatus = searchParams.get("status") || "";

  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<PlanId>(
    requestedPlan === "premium" ? "premium" : "pro"
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodId>("visa");
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [sandboxTx, setSandboxTx] = useState<{
    tranId: string;
    sandboxToken: string;
  } | null>(null);
  const [finalStatus, setFinalStatus] = useState<"idle" | "paid" | "failed" | "canceled">(
    queryStatus === "success"
      ? "paid"
      : queryStatus === "failed"
        ? "failed"
        : queryStatus === "canceled"
          ? "canceled"
          : "idle"
  );

  useEffect(() => {
    fetch("/api/subscription")
      .then((r) => r.json())
      .then((data) => {
        if (data.ok && Array.isArray(data.plans)) {
          setPlans(data.plans.filter((p: SubscriptionPlan) => p.id !== "free"));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!queryTranId) return;
    fetch(`/api/checkout/status?tranId=${encodeURIComponent(queryTranId)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok && data.transaction) {
          if (data.transaction.status === "paid") setFinalStatus("paid");
          else if (data.transaction.status === "failed") setFinalStatus("failed");
          else if (data.transaction.status === "canceled") setFinalStatus("canceled");
        }
      })
      .catch(() => {});
  }, [queryTranId]);

  const activePlan = plans.find((p) => p.id === selectedPlanId) || plans[0];

  async function handleStartCheckout() {
    if (!activePlan) return;
    setError("");
    setProcessing(true);
    try {
      const res = await fetch("/api/checkout/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: activePlan.id,
          paymentMethod,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not start checkout session.");
        return;
      }

      if (data.mode === "redirect" && data.gatewayUrl) {
        window.location.href = data.gatewayUrl;
        return;
      }

      if (data.mode === "sandbox" && data.tranId && data.sandboxToken) {
        setSandboxTx({ tranId: data.tranId, sandboxToken: data.sandboxToken });
      }
    } catch {
      setError("Network error while initializing payment.");
    } finally {
      setProcessing(false);
    }
  }

  async function handleSandboxAction(action: "confirm" | "cancel") {
    if (!sandboxTx) return;
    setProcessing(true);
    setError("");
    try {
      const res = await fetch("/api/webhooks/payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tranId: sandboxTx.tranId,
          sandboxToken: sandboxTx.sandboxToken,
          action,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Payment verification failed.");
        return;
      }
      setSandboxTx(null);
      setFinalStatus(action === "confirm" ? "paid" : "canceled");
    } catch {
      setError("Network error during payment verification.");
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            href="/dashboard/subscription"
            className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Subscription
          </Link>
          <h1 className="text-2xl font-bold text-white">Upgrade Your Plan</h1>
          <p className="text-sm text-slate-400 mt-1">
            Secure checkout supporting Visa, Mastercard, and MFS (bKash, Nagad, Rocket).
          </p>
        </div>
        <Badge variant="cyan">
          <Lock className="h-3 w-3" />
          SSL Encrypted
        </Badge>
      </div>

      {finalStatus === "paid" && (
        <Card className="border-emerald-500/40 bg-emerald-500/10 space-y-3">
          <div className="flex items-center gap-2.5 text-emerald-300">
            <CheckCircle2 className="h-6 w-6 shrink-0" />
            <h2 className="text-lg font-bold text-white">Payment Confirmed — Plan Upgraded!</h2>
          </div>
          <p className="text-sm text-slate-200">
            Your subscription has been activated and your monthly AI generation allowance is now
            updated across both the web Studio and Chrome Extension.
          </p>
          <div className="pt-1 flex gap-3">
            <Link
              href="/dashboard/studio"
              className="rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2 text-xs font-semibold text-white"
            >
              Open AI Comment Studio
            </Link>
            <Link
              href="/dashboard/subscription"
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white"
            >
              View Billing Details
            </Link>
          </div>
        </Card>
      )}

      {(finalStatus === "failed" || finalStatus === "canceled") && (
        <Card className="border-rose-500/35 bg-rose-500/10 flex items-center gap-3 text-sm text-rose-200">
          <XCircle className="h-5 w-5 text-rose-400 shrink-0" />
          <span>
            {finalStatus === "canceled"
              ? "Checkout was canceled. Your current plan was not changed."
              : "Payment could not be verified. Please try again or choose another method."}
          </span>
        </Card>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
        >
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading plans...</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Payment Methods & Plan Selector */}
          <Card className="lg:col-span-7 space-y-6">
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                1. Select Plan
              </span>
              <div className="grid grid-cols-2 gap-3">
                {plans.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPlanId(p.id)}
                    className={`rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                      selectedPlanId === p.id
                        ? "border-cyan-400 bg-cyan-500/15"
                        : "border-white/10 bg-[#060916]/80 hover:border-white/25"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">{p.name}</span>
                      <span className="font-mono text-sm font-bold text-cyan-300">${p.price}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {p.generationLimit.toLocaleString()} AI generations / mo
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                2. Payment Method
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PAYMENT_METHODS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPaymentMethod(m.id)}
                    className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      paymentMethod === m.id
                        ? "border-indigo-400 bg-indigo-500/15"
                        : "border-white/10 bg-[#060916]/80 hover:border-white/25"
                    }`}
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-cyan-300 shrink-0">
                      {m.category === "Card" ? (
                        <CreditCard className="h-4 w-4" />
                      ) : (
                        <Smartphone className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-white">{m.label}</div>
                      <div className="text-[10px] text-slate-400">{m.subtitle}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {sandboxTx ? (
              <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 space-y-3">
                <p className="text-xs font-semibold text-amber-200">
                  Sandbox Payment Gateway (Transaction {sandboxTx.tranId})
                </p>
                <p className="text-[11px] text-slate-300">
                  No live SSLCommerz or Stripe keys are set in environment variables. Simulate the
                  verified webhook callback below to test plan upgrade and billing status updates:
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    disabled={processing}
                    onClick={() => handleSandboxAction("confirm")}
                    className="flex-1"
                  >
                    {processing ? "Verifying..." : "Confirm Sandbox Payment"}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={processing}
                    onClick={() => handleSandboxAction("cancel")}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                disabled={processing || !activePlan}
                onClick={handleStartCheckout}
                className="w-full"
              >
                <ShieldCheck className="h-4 w-4" />
                {processing
                  ? "Initializing Gateway..."
                  : `Pay $${activePlan?.price ?? 0} USD with ${
                      PAYMENT_METHODS.find((m) => m.id === paymentMethod)?.label
                    }`}
              </Button>
            )}
          </Card>

          {/* Order Summary */}
          {activePlan && (
            <Card className="lg:col-span-5 space-y-5 h-fit">
              <h2 className="text-base font-semibold text-white">Order Summary</h2>
              <div className="space-y-2.5 text-sm border-b border-white/10 pb-4">
                <div className="flex justify-between">
                  <span className="text-slate-400">Plan</span>
                  <span className="font-semibold text-white">{activePlan.name} (Monthly)</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Quota</span>
                  <span className="text-cyan-300 font-mono">
                    {activePlan.generationLimit.toLocaleString()} / mo
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Method</span>
                  <span className="text-slate-200 uppercase text-xs font-mono">
                    {paymentMethod}
                  </span>
                </div>
              </div>

              <ul className="space-y-2 text-xs text-slate-300">
                {activePlan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check className="h-3.5 w-3.5 text-cyan-400 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>

              <div className="border-t border-white/10 pt-4 flex items-baseline justify-between">
                <span className="text-sm font-medium text-slate-300">Total Due Today</span>
                <span className="text-2xl font-bold text-white">${activePlan.price} USD</span>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-400">Loading checkout...</div>}>
      <CheckoutContent />
    </Suspense>
  );
}
