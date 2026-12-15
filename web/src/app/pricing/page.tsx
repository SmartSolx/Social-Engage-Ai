import Link from "next/link";
import { Check } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Badge, Card } from "@/components/ui/primitives";
import { getSubscriptionPlans } from "@/lib/db/store";

export default function PricingPage() {
  const plans = getSubscriptionPlans();

  return (
    <div className="min-h-screen flex flex-col bg-[#050814]">
      <Navbar />
      <main className="flex-1 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center max-w-2xl mx-auto space-y-4">
            <Badge variant="cyan">Pricing (USD)</Badge>
            <h1 className="text-4xl font-bold text-white sm:text-5xl">
              Configurable Plans Built for Every Stage
            </h1>
            <p className="text-slate-400">
              All plans share usage across the web AI Comment Studio and connected Chrome Extension.
              Free-tier AI provider quotas depend on your selected provider&apos;s limits.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {plans.map((plan) => (
              <Card
                key={plan.id}
                hover
                className={
                  plan.id === "pro"
                    ? "border-cyan-400/40 shadow-lg shadow-cyan-500/10"
                    : ""
                }
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold text-white">{plan.name}</h2>
                  {plan.id === "pro" && <Badge variant="cyan">Recommended</Badge>}
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-4xl font-bold text-white">${plan.price}</span>
                  <span className="text-sm text-slate-400">/ {plan.billingPeriod} (USD)</span>
                </div>
                <p className="mt-2 text-xs font-medium text-cyan-300">
                  Up to {plan.generationLimit.toLocaleString()} AI generations / month
                </p>

                <ul className="mt-6 space-y-3 text-sm text-slate-300">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/signup"
                  className={`mt-8 block w-full rounded-xl py-3 text-center text-sm font-semibold transition-all ${
                    plan.id === "pro"
                      ? "bg-gradient-to-r from-cyan-500 via-indigo-500 to-violet-500 text-white hover:brightness-110"
                      : "border border-white/15 bg-white/5 text-white hover:bg-white/10"
                  }`}
                >
                  {plan.price === 0 ? "Start Free" : `Get ${plan.name}`}
                </Link>
              </Card>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
