"use client";

import { useEffect, useState } from "react";
import { Check, Info } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import type { PlanId, SubscriptionPlan, UsageSummary } from "@/lib/db/types";

export default function SubscriptionPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [currentPlan, setCurrentPlan] = useState<PlanId>("free");
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<PlanId | null>(null);
  const [message, setMessage] = useState("");

  async function loadData() {
    const res = await fetch("/api/subscription");
    if (res.ok) {
      const data = await res.json();
      if (data.ok) {
        setPlans(data.plans || []);
        setCurrentPlan(data.subscription?.planId || "free");
        setUsage(data.usage || null);
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleSelectPlan(planId: PlanId) {
    setUpdatingId(planId);
    setMessage("");
    try {
      const res = await fetch("/api/subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setCurrentPlan(data.subscription.planId);
        setUsage(data.usage);
        setMessage(`Plan updated to ${data.usage.planName}.`);
      }
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white">Subscription &amp; Billing</h1>
        <p className="text-sm text-slate-400 mt-1">
          Manage your Social Engage AI tier and monthly generation allowance.
        </p>
      </div>

      <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/5 p-4 flex items-start gap-3 text-xs text-slate-300">
        <Info className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
        <p>
          <strong>Zero-Budget MVP Architecture:</strong> Entitlements, plan limits, and usage
          resets are enforced server-side. Payment gateway checkout (Stripe / Paddle / Lemon
          Squeezy) is modular and can be connected later without changing plan logic.
        </p>
      </div>

      {usage && (
        <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-400">Active Plan</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-xl font-bold text-white">{usage.planName}</span>
              <Badge variant="emerald">Active</Badge>
            </div>
          </div>
          <div className="text-sm text-slate-300">
            Usage this period ({usage.period}):{" "}
            <strong className="text-cyan-400">
              {usage.used} / {usage.limit}
            </strong>
          </div>
        </Card>
      )}

      {message && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
          {message}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Loading plans...</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {plans.map((plan) => {
            const isCurrent = plan.id === currentPlan;
            return (
              <Card
                key={plan.id}
                className={isCurrent ? "border-cyan-400/50 shadow-lg shadow-cyan-500/10" : ""}
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-white">{plan.name}</h2>
                  {isCurrent && <Badge variant="cyan">Current</Badge>}
                </div>
                <div className="mt-3 flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-white">${plan.price}</span>
                  <span className="text-xs text-slate-400">/ month (USD)</span>
                </div>
                <p className="mt-1 text-xs text-cyan-300">
                  {plan.generationLimit.toLocaleString()} generations / month
                </p>

                <ul className="mt-5 space-y-2 text-xs text-slate-300">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check className="h-3.5 w-3.5 text-cyan-400 shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  type="button"
                  variant={isCurrent ? "secondary" : "primary"}
                  disabled={isCurrent || updatingId === plan.id}
                  onClick={() => handleSelectPlan(plan.id)}
                  className="mt-6 w-full"
                >
                  {isCurrent
                    ? "Current Plan"
                    : updatingId === plan.id
                      ? "Updating..."
                      : `Switch to ${plan.name}`}
                </Button>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
