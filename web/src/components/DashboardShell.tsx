"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CreditCard,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquarePlus,
  Settings,
  Share2,
  Shield,
  Sparkles,
  UserPen,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Badge } from "@/components/ui/primitives";

interface DashboardUser {
  id: string;
  email: string;
  fullName: string;
  role: "user" | "admin";
}

interface DashboardShellProps {
  user: DashboardUser;
  planName: string;
  used: number;
  limit: number;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/studio", label: "AI Engagement Studio", icon: MessageSquarePlus },
  { href: "/dashboard/targets", label: "Target Profiles", icon: Users },
  { href: "/dashboard/persona", label: "Writing Persona", icon: UserPen },
  { href: "/dashboard/platforms", label: "Social Platforms", icon: Share2 },
  { href: "/dashboard/tools", label: "AI Tools", icon: Sparkles },
  { href: "/dashboard/usage", label: "Usage & Limits", icon: BarChart3 },
  { href: "/dashboard/subscription", label: "Subscription", icon: CreditCard },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
  { href: "/dashboard/help", label: "Help & Support", icon: HelpCircle },
];

export function DashboardShell({
  user,
  planName,
  used,
  limit,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const navContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <BrandLogo href="/dashboard" size="sm" />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden rounded-lg p-1.5 text-slate-400 hover:bg-white/5 hover:text-white"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="Dashboard navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? "bg-gradient-to-r from-cyan-500/15 to-indigo-500/15 text-cyan-300 border border-cyan-500/30"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-200 border border-transparent"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {user.role === "admin" && (
            <Link
              href="/dashboard/admin"
              onClick={() => setSidebarOpen(false)}
              className={`mt-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                pathname === "/dashboard/admin"
                  ? "bg-violet-500/15 text-violet-300 border border-violet-500/30"
                  : "text-violet-400/80 hover:bg-violet-500/10 hover:text-violet-300 border border-transparent"
              }`}
            >
              <Shield className="h-4 w-4 shrink-0" />
              <span>Admin Panel</span>
            </Link>
          )}
        </nav>
      </div>

      <div className="space-y-3 border-t border-white/10 pt-4">
        <div className="rounded-xl border border-white/10 bg-[#060916] p-3 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400">{planName} Plan</span>
            <span className="font-mono text-cyan-400">
              {used}/{limit}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 transition-all"
              style={{ width: `${Math.min(100, Math.round((used / Math.max(1, limit)) * 100))}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between px-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium text-white">{user.fullName}</p>
            <p className="truncate text-[11px] text-slate-500">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Log out"
            className="rounded-lg p-2 text-slate-400 hover:bg-white/5 hover:text-rose-400 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#030612] hero-glow">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-white/10 bg-[#060a18]/75 backdrop-blur-2xl">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 bg-[#060a18]/95 backdrop-blur-2xl border-r border-white/10 h-full">
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-white/10 bg-[#030612]/65 px-4 sm:px-6 backdrop-blur-2xl">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-300 hover:bg-white/5"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="text-sm font-medium text-slate-300 hidden sm:inline">
              Workspace
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Badge variant="cyan">{planName}</Badge>
            <Link
              href="/dashboard/studio"
              className="rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 px-3.5 py-1.5 text-xs font-semibold text-white hover:brightness-110 transition-all"
            >
              New Comment
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
