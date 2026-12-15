"use client";

import { useState } from "react";
import { Shield } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";
import type { PlanId, SubscriptionPlan } from "@/lib/db/types";

interface AdminOverviewData {
  totalUsers: number;
  totalGenerations: number;
  monthlyGenerations: number;
  activeExtensionDevices: number;
  platformCounts: Record<string, number>;
  providerCounts: Record<string, number>;
  plans: SubscriptionPlan[];
  users: Array<{
    id: string;
    email: string;
    fullName: string;
    role: "user" | "admin";
    planId: PlanId;
    monthlyUsed: number;
    monthlyLimit: number;
    createdAt: string;
  }>;
  storageMode: string;
}

export function AdminDashboardClient({
  initialOverview,
}: {
  initialOverview: AdminOverviewData;
}) {
  const [overview, setOverview] = useState(initialOverview);
  const [statusMsg, setStatusMsg] = useState("");

  async function refreshOverview() {
    const res = await fetch("/api/admin/overview");
    if (res.ok) {
      const data = await res.json();
      if (data.ok) setOverview(data.overview);
    }
  }

  async function handleUserPlanChange(userId: string, planId: PlanId) {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ planId }),
    });
    if (res.ok) {
      setStatusMsg("User plan updated.");
      await refreshOverview();
    }
  }

  async function handlePlanLimitChange(planId: PlanId, generationLimit: number) {
    if (!Number.isFinite(generationLimit) || generationLimit <= 0) return;
    const res = await fetch(`/api/admin/plans/${planId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ generationLimit }),
    });
    if (res.ok) {
      setStatusMsg(`Updated ${planId} plan limit to ${generationLimit}.`);
      await refreshOverview();
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-violet-400" />
            <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Server-verified administrator controls, user management, and plan configuration.
          </p>
        </div>
        <Badge variant="indigo">Storage: {overview.storageMode}</Badge>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          {statusMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs text-slate-400">Registered Users</p>
          <p className="mt-1 text-2xl font-bold text-white">{overview.totalUsers}</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-400">Monthly Generations</p>
          <p className="mt-1 text-2xl font-bold text-cyan-300">{overview.monthlyGenerations}</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-400">Total Generations</p>
          <p className="mt-1 text-2xl font-bold text-white">{overview.totalGenerations}</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-400">Active Extension Devices</p>
          <p className="mt-1 text-2xl font-bold text-indigo-300">
            {overview.activeExtensionDevices}
          </p>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="space-y-3">
          <h2 className="text-base font-semibold text-white">Platform Usage Breakdown</h2>
          <div className="space-y-2 text-xs">
            {Object.entries(overview.platformCounts).map(([platform, count]) => (
              <div
                key={platform}
                className="flex items-center justify-between rounded-xl bg-[#060916] px-3.5 py-2.5 border border-white/10"
              >
                <span className="capitalize text-slate-200">{platform}</span>
                <span className="font-mono text-cyan-400">{count}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-3">
          <h2 className="text-base font-semibold text-white">Plan Limits Configuration</h2>
          <div className="space-y-2.5 text-xs">
            {overview.plans.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl bg-[#060916] px-3.5 py-2.5 border border-white/10"
              >
                <div>
                  <span className="font-semibold text-white">{p.name}</span>
                  <span className="ml-2 text-slate-500">${p.price}/mo</span>
                </div>
                <div className="flex items-center gap-2">
                  <label className="text-slate-400" htmlFor={`limit-${p.id}`}>
                    Limit:
                  </label>
                  <input
                    id={`limit-${p.id}`}
                    type="number"
                    min={1}
                    defaultValue={p.generationLimit}
                    onBlur={(e) => handlePlanLimitChange(p.id, Number(e.target.value))}
                    className="w-24 rounded-lg border border-white/15 bg-[#0b1124] px-2 py-1 text-right font-mono text-white"
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-white">Registered Users</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/10 text-slate-400">
                <th className="py-2.5 pr-4">User</th>
                <th className="py-2.5 pr-4">Role</th>
                <th className="py-2.5 pr-4">Usage</th>
                <th className="py-2.5">Plan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-slate-300">
              {overview.users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4">
                    <div className="font-medium text-white">{u.fullName}</div>
                    <div className="text-slate-500">{u.email}</div>
                  </td>
                  <td className="py-3 pr-4">
                    <Badge variant={u.role === "admin" ? "indigo" : "default"}>{u.role}</Badge>
                  </td>
                  <td className="py-3 pr-4 font-mono">
                    {u.monthlyUsed} / {u.monthlyLimit}
                  </td>
                  <td className="py-3">
                    <select
                      aria-label={`Change plan for ${u.email}`}
                      value={u.planId}
                      onChange={(e) => handleUserPlanChange(u.id, e.target.value as PlanId)}
                      className="rounded-lg border border-white/15 bg-[#060916] px-2.5 py-1 text-xs text-white"
                    >
                      <option value="free">Free</option>
                      <option value="pro">Pro</option>
                      <option value="premium">Premium</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
