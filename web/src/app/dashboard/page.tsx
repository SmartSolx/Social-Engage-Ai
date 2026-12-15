import Link from "next/link";
import { ArrowRight, Download, Puzzle, MessageSquarePlus, Sparkles, Zap } from "lucide-react";
import { requireAuthenticatedUser } from "@/lib/auth";
import {
  getUserSettings,
  getUserUsageSummary,
  listExtensionDevices,
  listUserGenerations,
} from "@/lib/db/store";
import { Badge, Card } from "@/components/ui/primitives";

export default async function DashboardOverviewPage() {
  const ctx = await requireAuthenticatedUser();
  const usage = getUserUsageSummary(ctx.user.id);
  const settings = getUserSettings(ctx.user.id);
  const devices = listExtensionDevices(ctx.user.id);
  const recent = listUserGenerations(ctx.user.id, 5);

  const enabledPlatforms = [
    settings.enabledLinkedIn ? "LinkedIn" : null,
    settings.enabledFacebook ? "Facebook" : null,
    settings.enabledX ? "X (Twitter)" : null,
  ].filter(Boolean) as string[];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Welcome back, {ctx.user.fullName}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage your AI Comment Studio, Writing Persona, and Chrome Extension sync.
          </p>
        </div>
        <Link
          href="/dashboard/studio"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-violet-500 px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 transition-all"
        >
          <MessageSquarePlus className="h-4 w-4" />
          Open AI Comment Studio
        </Link>
      </div>

      {/* KPI Cards (Real DB Values Only) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-xs font-medium text-slate-400">Current Plan</p>
          <div className="mt-2 flex items-center justify-between">
            <span className="text-2xl font-bold text-white">{usage.planName}</span>
            <Badge variant="cyan">{ctx.subscription.status}</Badge>
          </div>
          {usage.planId === "free" && (
            <Link
              href="/dashboard/subscription"
              className="mt-3 inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300"
            >
              Upgrade plan <ArrowRight className="h-3 w-3" />
            </Link>
          )}
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-400">Monthly AI Usage ({usage.period})</p>
          <p className="mt-2 text-2xl font-bold text-white">
            {usage.used} <span className="text-sm font-normal text-slate-400">/ {usage.limit}</span>
          </p>
          <div className="mt-3 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500"
              style={{
                width: `${Math.min(100, Math.round((usage.used / Math.max(1, usage.limit)) * 100))}%`,
              }}
            />
          </div>
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-400">Remaining Credits</p>
          <p className="mt-2 text-2xl font-bold text-cyan-300">{usage.remaining}</p>
          <p className="mt-3 text-xs text-slate-500">Shared across web &amp; extension</p>
        </Card>

        <Card>
          <p className="text-xs font-medium text-slate-400">Chrome Extension</p>
          <div className="mt-2 flex items-center gap-2">
            <Puzzle className="h-5 w-5 text-indigo-400" />
            <span className="text-lg font-bold text-white">
              {devices.length > 0 ? `${devices.length} Connected` : "Not Connected"}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard/platforms"
              className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300"
            >
              {devices.length > 0 ? "Manage devices" : "Connect extension"}{" "}
              <ArrowRight className="h-3 w-3" />
            </Link>
            <a
              href="/downloads/social-engage-ai-extension.zip"
              download="social-engage-ai-extension.zip"
              className="inline-flex items-center gap-1 text-xs text-cyan-400 hover:text-cyan-300"
            >
              <Download className="h-3 w-3" />
              Download ZIP
            </a>
          </div>
        </Card>
      </div>

      {/* Platform Status + Quick Actions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Enabled Platforms</h2>
            <Link href="/dashboard/platforms" className="text-xs text-cyan-400 hover:text-cyan-300">
              Configure
            </Link>
          </div>
          <div className="space-y-2">
            {["LinkedIn", "Facebook", "X (Twitter)"].map((name) => {
              const active = enabledPlatforms.includes(name);
              return (
                <div
                  key={name}
                  className="flex items-center justify-between rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm"
                >
                  <span className="text-slate-200">{name}</span>
                  <Badge variant={active ? "emerald" : "default"}>
                    {active ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-slate-500">
            Controls where the Chrome Extension injects comment helpers. No social account login
            credentials are stored.
          </p>
        </Card>

        <Card className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-white">Recent AI Generations</h2>
            <Link href="/dashboard/studio" className="text-xs text-cyan-400 hover:text-cyan-300">
              View all in Studio
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 p-8 text-center space-y-3">
              <Sparkles className="h-7 w-7 text-cyan-400 mx-auto" />
              <p className="text-sm text-slate-300">No comments generated yet.</p>
              <p className="text-xs text-slate-500">
                Try the AI Comment Studio to craft your first post-specific reply.
              </p>
              <Link
                href="/dashboard/studio"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/15"
              >
                <Zap className="h-3.5 w-3.5 text-cyan-400" />
                Generate First Comment
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {recent.map((g) => (
                <div
                  key={g.id}
                  className="rounded-xl border border-white/10 bg-[#060916] p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <Badge variant="indigo">{g.platform}</Badge>
                      <Badge variant="cyan">{g.tone}</Badge>
                      <span className="text-slate-500">{g.source}</span>
                    </div>
                    <span className="text-slate-500">
                      {new Date(g.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-slate-200">{g.generatedContent}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
