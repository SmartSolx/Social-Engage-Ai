"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, Loader2, Lock, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Badge, Card } from "@/components/ui/primitives";
import type { OAuthProviderId } from "@/lib/db/types";

interface ProviderStatus {
  id: OAuthProviderId;
  name: string;
  configured: boolean;
  envHint: string;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.3 0 6.08-1.09 8.11-2.96l-3.88-3.05c-1.09.73-2.49 1.16-4.23 1.16-3.25 0-6-2.19-6.98-5.14H1.01v3.14C3.05 21.21 7.23 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.02 14.01A7.18 7.18 0 0 1 4.64 12c0-.7.13-1.38.38-2.01V6.85H1.01A11.98 11.98 0 0 0 0 12c0 1.93.46 3.76 1.01 5.15l4.01-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.23 0 3.05 2.79 1.01 6.85l4.01 3.14c.98-2.95 3.73-5.24 6.98-5.24Z"
      />
    </svg>
  );
}

function LinkedInIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-current" aria-hidden="true">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-current" aria-hidden="true">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-current" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

const PROVIDER_CONFIG: Array<{
  id: OAuthProviderId;
  name: string;
  label: string;
  icon: () => React.ReactNode;
  buttonClass: string;
}> = [
  {
    id: "google",
    name: "Google",
    label: "Continue with Google",
    icon: GoogleIcon,
    buttonClass:
      "bg-white text-slate-900 hover:bg-slate-100 border border-white/80 shadow-lg shadow-white/5",
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    label: "Continue with LinkedIn",
    icon: LinkedInIcon,
    buttonClass:
      "bg-[#0A66C2]/90 text-white hover:bg-[#0A66C2] border border-[#378fe9]/50 shadow-lg shadow-[#0A66C2]/20",
  },
  {
    id: "facebook",
    name: "Facebook",
    label: "Continue with Facebook",
    icon: FacebookIcon,
    buttonClass:
      "bg-[#1877F2]/90 text-white hover:bg-[#1877F2] border border-[#4599ff]/50 shadow-lg shadow-[#1877F2]/20",
  },
  {
    id: "x",
    name: "X",
    label: "Continue with X",
    icon: XIcon,
    buttonClass:
      "bg-slate-950/90 text-white hover:bg-black border border-white/20 hover:border-cyan-400/50 shadow-lg shadow-black/40",
  },
];

export function SocialAuthCard({
  nextUrl = "/dashboard",
  initialError = "",
}: {
  nextUrl?: string;
  initialError?: string;
}) {
  const urlError = initialError;

  const [loadingProvider, setLoadingProvider] = useState<OAuthProviderId | null>(null);
  const [statuses, setStatuses] = useState<Record<string, ProviderStatus>>({});
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    fetch("/api/auth/oauth/providers")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok && Array.isArray(data.providers)) {
          const map: Record<string, ProviderStatus> = {};
          for (const p of data.providers) {
            map[p.id] = p;
          }
          setStatuses(map);
        }
      })
      .catch(() => {});
  }, []);

  const displayError = localError || urlError;

  function handleProviderClick(providerId: OAuthProviderId) {
    setLocalError("");
    const status = statuses[providerId];
    if (status && !status.configured) {
      setLocalError(
        `${status.name} OAuth is not configured yet on this server. Set ${status.envHint} in your environment variables.`
      );
      return;
    }
    setLoadingProvider(providerId);
    const target = `/api/auth/oauth/${providerId}?next=${encodeURIComponent(nextUrl)}`;
    window.location.href = target;
  }

  return (
    <Card className="w-full max-w-md p-7 sm:p-9 relative overflow-hidden">
      <div className="pointer-events-none absolute -top-24 -right-24 h-48 w-48 rounded-full bg-cyan-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 h-48 w-48 rounded-full bg-violet-500/15 blur-3xl" />

      <div className="relative space-y-6">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <BrandLogo size="lg" />
          </div>
          <Badge variant="cyan">
            <Lock className="h-3 w-3" />
            OAuth 2.0 / OpenID Connect
          </Badge>
          <h1 className="text-2xl sm:text-[1.65rem] font-bold tracking-tight text-white">
            Welcome to Social Engage AI
          </h1>
          <p className="text-sm text-slate-300">
            Your AI-powered social engagement assistant. Sign in to continue.
          </p>
        </div>

        {displayError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200"
          >
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{displayError}</span>
          </div>
        )}

        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <span className="h-px flex-1 bg-white/10" />
            <span className="text-xs font-medium uppercase tracking-wider text-slate-300">
              Continue with
            </span>
            <span className="h-px flex-1 bg-white/10" />
          </div>

          <div className="grid grid-cols-4 gap-3">
            {PROVIDER_CONFIG.map((item) => {
              const Icon = item.icon;
              const isLoading = loadingProvider === item.id;
              const status = statuses[item.id];
              const isUnconfigured = status ? !status.configured : false;

              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={loadingProvider !== null}
                  onClick={() => handleProviderClick(item.id)}
                  aria-label={item.label}
                  title={isUnconfigured ? `${item.label} (Setup needed)` : item.label}
                  className={`relative flex h-13 items-center justify-center rounded-xl transition-all duration-150 hover:-translate-y-0.5 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${item.buttonClass}`}
                >
                  {isLoading ? <Loader2 className="h-5 w-5 animate-spin shrink-0" /> : <Icon />}
                  {isUnconfigured && (
                    <span
                      aria-hidden="true"
                      className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-amber-400 ring-2 ring-[#070b1a]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 flex items-center gap-2.5 text-[11px] text-slate-400">
          <ShieldCheck className="h-4 w-4 text-cyan-400 shrink-0" />
          <span>
            Verified server-side OAuth authentication. No passwords stored; your Chrome Extension
            syncs securely with your unified account.
          </span>
        </div>

        <p className="text-center text-[11px] text-slate-400 leading-relaxed">
          By continuing, you agree to our{" "}
          <Link href="/terms" className="text-cyan-400 hover:text-cyan-300 underline">
            Terms of Service
          </Link>{" "}
          and{" "}
          <Link href="/privacy" className="text-cyan-400 hover:text-cyan-300 underline">
            Privacy Policy
          </Link>
          .
        </p>
      </div>
    </Card>
  );
}
