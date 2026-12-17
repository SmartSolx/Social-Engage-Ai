"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, CreditCard, Info } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import type { PaymentTransaction, PlanId, SubscriptionPlan, UsageSummary } from "@/lib/db/types";

export default function SubscriptionPage() {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [currentPlan, setCurrentPlan] = useState<PlanId>("free");
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<PlanId | null>(null);
  const [message, setMessage] = useState("");

  async function loadData() {
    const [subRes, txRes] = await Promise.all([
      fetch("/api/subscription"),
      fetch("/api/checkout/status"),
    ]);
    if (subRes.ok) {
      const data = await subRes.json();
      if (data.ok) {
        setPlans(data.plans || []);
        setCurrentPlan(data.subscription?.planId || "free");
        setUsage(data.usage || null);
      }
    }
    if (txRes.ok) {
      const txData = await txRes.json();
      if (txData.ok) setTransactions(txData.transactions || []);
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

                {plan.price === 0 || isCurrent ? (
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
                ) : (
                  <Link
                    href={`/dashboard/checkout?plan=${plan.id}`}
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-violet-500 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-indigo-500/20 hover:brightness-110 transition-all"
                  >
                    <CreditCard className="h-4 w-4" />
                    Upgrade to {plan.name} (${plan.price})
                  </Link>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {transactions.length > 0 && (
        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-white">Recent Billing Transactions</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2 pr-4">Transaction ID</th>
                  <th className="py-2 pr-4">Plan</th>
                  <th className="py-2 pr-4">Method</th>
                  <th className="py-2 pr-4">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-300">
                {transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2.5 pr-4 font-mono text-slate-400">{tx.tranId}</td>
                    <td className="py-2.5 pr-4 capitalize">{tx.planId}</td>
                    <td className="py-2.5 pr-4 uppercase font-mono">{tx.paymentMethod}</td>
                    <td className="py-2.5 pr-4 font-mono">${tx.amount} {tx.currency}</td>
                    <td className="py-2.5">
                      <Badge
                        variant={
                          tx.status === "paid"
                            ? "emerald"
                            : tx.status === "pending"
                              ? "amber"
                              : "rose"
                        }
                      >
                        {tx.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
