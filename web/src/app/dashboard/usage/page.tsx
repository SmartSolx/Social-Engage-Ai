import Link from "next/link";
import { requireAuthenticatedUser } from "@/lib/auth";
import { getUserUsageSummary, listUserUsageRecords } from "@/lib/db/store";
import { Badge, Card } from "@/components/ui/primitives";

export default async function UsageLimitsPage() {
  const ctx = await requireAuthenticatedUser();
  const summary = getUserUsageSummary(ctx.user.id);
  const records = listUserUsageRecords(ctx.user.id, 30);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Usage &amp; Limits</h1>
          <p className="text-sm text-slate-400 mt-1">
            Centralized monthly usage accounting shared between the web Studio and Chrome Extension.
          </p>
        </div>
        <Link
          href="/dashboard/subscription"
          className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10"
        >
          Manage Plan
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <p className="text-xs text-slate-400">Billing Period</p>
          <p className="mt-1 text-2xl font-bold font-mono text-white">{summary.period}</p>
        </Card>
        <Card>
          <p className="text-xs text-slate-400">Generations Used</p>
          <p className="mt-1 text-2xl font-bold text-white">
            {summary.used} <span className="text-sm font-normal text-slate-400">/ {summary.limit}</span>
          </p>
        </Card>
        <Card>
          <p className="text-xs text-slate-400">Remaining Allowance</p>
          <p className="mt-1 text-2xl font-bold text-cyan-300">{summary.remaining}</p>
        </Card>
      </div>

      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-white">Recent Usage Ledger</h2>
        {records.length === 0 ? (
          <p className="text-sm text-slate-400">No usage recorded in the current period yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 pr-4">Source</th>
                  <th className="py-2.5 pr-4">Platform</th>
                  <th className="py-2.5 pr-4">Tone</th>
                  <th className="py-2.5 pr-4">Provider</th>
                  <th className="py-2.5">Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-300">
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 pr-4 font-mono text-slate-400">
                      {new Date(r.createdAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4">
                      <Badge variant={r.source === "extension" ? "indigo" : "cyan"}>
                        {r.source}
                      </Badge>
                    </td>
                    <td className="py-2.5 pr-4 capitalize">{r.platform}</td>
                    <td className="py-2.5 pr-4 capitalize">{r.tone}</td>
                    <td className="py-2.5 pr-4">{r.provider}</td>
                    <td className="py-2.5 font-mono">{r.quantity}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
