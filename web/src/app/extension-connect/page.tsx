"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Puzzle, Copy, ShieldCheck } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Badge, Button, Card } from "@/components/ui/primitives";

function ExtensionConnectContent() {
  const searchParams = useSearchParams();
  const code = searchParams.get("code") || "";
  const deviceIdentifier = searchParams.get("device") || "";
  const deviceName = searchParams.get("name") || "Chrome Extension";

  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [approving, setApproving] = useState(false);
  const [status, setStatus] = useState<"idle" | "paired" | "manual" | "error">("idle");
  const [manualToken, setManualToken] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.ok && data.user?.email) {
          setUserEmail(data.user.email);
        }
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  async function handleApprove() {
    setApproving(true);
    setError("");
    try {
      const res = await fetch("/api/extension/pair/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, deviceIdentifier, deviceName }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatus("error");
        setError(data.error || "Could not authorize extension.");
        return;
      }
      if (data.mode === "paired") {
        setStatus("paired");
      } else {
        setManualToken(data.accessToken || "");
        setStatus("manual");
      }
    } catch {
      setStatus("error");
      setError("Network error while authorizing extension.");
    } finally {
      setApproving(false);
    }
  }

  const currentUrl =
    typeof window !== "undefined"
      ? window.location.pathname + window.location.search
      : "/extension-connect";

  return (
    <Card className="w-full max-w-lg p-8 space-y-6">
      <div className="text-center space-y-3">
        <div className="flex justify-center">
          <BrandLogo size="lg" />
        </div>
        <Badge variant="cyan">
          <Puzzle className="h-3.5 w-3.5" />
          Chrome Extension Authorization
        </Badge>
        <h1 className="text-2xl font-bold text-white">Connect Your Chrome Extension</h1>
        <p className="text-sm text-slate-400">
          Link your browser extension to sync your Writing Persona, platform toggles, and monthly
          generation allowance.
        </p>
      </div>

      {checkingAuth ? (
        <div className="py-6 text-center text-sm text-slate-400">Checking account session...</div>
      ) : !userEmail ? (
        <div className="space-y-4 text-center">
          <p className="text-sm text-slate-300">
            Please log in or create an account first so we can bind the extension to your workspace.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              href={`/login?next=${encodeURIComponent(currentUrl)}`}
              className="flex-1 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-500 to-violet-500 py-2.5 text-sm font-semibold text-white text-center"
            >
              Log In to Connect
            </Link>
            <Link
              href={`/signup?next=${encodeURIComponent(currentUrl)}`}
              className="flex-1 rounded-xl border border-white/15 bg-white/5 py-2.5 text-sm font-semibold text-white text-center"
            >
              Sign Up Free
            </Link>
          </div>
        </div>
      ) : status === "paired" ? (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center space-y-3">
          <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto" />
          <h2 className="text-base font-semibold text-white">Extension Connected!</h2>
          <p className="text-xs text-slate-300">
            Your Chrome Extension is now authorized for <strong>{userEmail}</strong>. You can
            return to the extension popup or close this tab.
          </p>
          <Link
            href="/dashboard"
            className="inline-block rounded-xl bg-white/10 px-4 py-2 text-xs font-medium text-white hover:bg-white/15"
          >
            Go to Dashboard
          </Link>
        </div>
      ) : status === "manual" ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-4 text-xs text-cyan-200">
            Copy this short-lived extension token and paste it into your Chrome Extension popup
            under &ldquo;Manual Token Connect&rdquo;.
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={manualToken}
              className="flex-1 rounded-xl border border-white/10 bg-[#060916] px-3 py-2 text-xs font-mono text-slate-200"
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(manualToken);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              <Copy className="h-3.5 w-3.5" />
              {copied ? "Copied" : "Copy"}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="rounded-xl border border-white/10 bg-[#060916] p-4 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Signed in as</span>
              <span className="text-white font-medium">{userEmail}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Device</span>
              <span className="text-slate-200">{deviceName}</span>
            </div>
            {code && (
              <div className="flex justify-between">
                <span className="text-slate-400">Pairing Code</span>
                <span className="font-mono text-cyan-400">{code}</span>
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
              {error}
            </div>
          )}

          <Button onClick={handleApprove} disabled={approving} className="w-full">
            <ShieldCheck className="h-4 w-4" />
            {approving ? "Authorizing..." : "Authorize Chrome Extension"}
          </Button>
        </div>
      )}
    </Card>
  );
}

export default function ExtensionConnectPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050814] hero-glow px-4 py-12">
      <Suspense fallback={<div className="text-sm text-slate-400">Loading...</div>}>
        <ExtensionConnectContent />
      </Suspense>
    </div>
  );
}
