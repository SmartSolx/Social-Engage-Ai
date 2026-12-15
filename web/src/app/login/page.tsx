"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { X } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { OtpVerificationStep } from "@/components/OtpVerificationStep";
import { Button, Card } from "@/components/ui/primitives";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [otpChallenge, setOtpChallenge] = useState<{
    challengeId: string;
    email: string;
    devCode?: string;
  } | null>(null);

  // Forgot Password modal state
  const [resetOpen, setResetOpen] = useState(false);
  const [resetStep, setResetStep] = useState<"request" | "verify" | "done">("request");
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [resetMsg, setResetMsg] = useState("");
  const [devCode, setDevCode] = useState("");
  const [resetError, setResetError] = useState("");
  const [resetLoading, setResetLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Invalid email or password.");
        return;
      }
      if (data.requiresOtp && data.challengeId) {
        setOtpChallenge({
          challengeId: data.challengeId,
          email: data.email || email,
          devCode: data.devOtpCode,
        });
        return;
      }
      router.push(nextUrl);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestReset(e: React.FormEvent) {
    e.preventDefault();
    setResetError("");
    setResetMsg("");
    setDevCode("");
    setResetLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: resetEmail }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setResetError(data.error || "Could not start password reset.");
        return;
      }
      setResetMsg(data.message || "Reset code sent.");
      if (data.devResetCode) setDevCode(data.devResetCode);
      setResetStep("verify");
    } catch {
      setResetError("Network error. Please try again.");
    } finally {
      setResetLoading(false);
    }
  }

  async function handleConfirmReset(e: React.FormEvent) {
    e.preventDefault();
    setResetError("");
    setResetLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: resetEmail,
          code: resetCode,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setResetError(data.error || "Invalid or expired reset code.");
        return;
      }
      setResetMsg(data.message || "Password updated.");
      setResetStep("done");
      setEmail(resetEmail);
    } catch {
      setResetError("Network error. Please try again.");
    } finally {
      setResetLoading(false);
    }
  }

  return (
    <>
      <Card className="w-full max-w-md p-8">
        <div className="text-center mb-6">
          <div className="flex justify-center mb-4">
            <BrandLogo size="lg" />
          </div>
          {!otpChallenge && (
            <>
              <h1 className="text-2xl font-bold text-white">Welcome Back</h1>
              <p className="mt-1 text-sm text-slate-400">
                Log in to your Social Engage AI workspace
              </p>
            </>
          )}
        </div>

        {otpChallenge ? (
          <OtpVerificationStep
            challengeId={otpChallenge.challengeId}
            email={otpChallenge.email}
            purpose="login"
            initialDevCode={otpChallenge.devCode}
            onVerified={() => {
              router.push(nextUrl);
              router.refresh();
            }}
            onBack={() => setOtpChallenge(null)}
          />
        ) : (
          <>
            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              aria-invalid={Boolean(error)}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@gmail.com"
              className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="text-xs font-medium text-slate-300">
                Password
              </label>
              <button
                type="button"
                onClick={() => {
                  setResetEmail(email);
                  setResetStep("request");
                  setResetError("");
                  setResetMsg("");
                  setDevCode("");
                  setResetOpen(true);
                }}
                className="text-xs text-cyan-400 hover:text-cyan-300 cursor-pointer"
              >
                Forgot Password?
              </button>
            </div>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              required
              aria-invalid={Boolean(error)}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Signing in..." : "Log In"}
          </Button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-400">
          Don&apos;t have an account?{" "}
          <Link
            href={`/signup${nextUrl !== "/dashboard" ? `?next=${encodeURIComponent(nextUrl)}` : ""}`}
            className="text-cyan-400 hover:text-cyan-300 font-medium"
          >
            Start Free
          </Link>
        </p>
          </>
        )}
      </Card>

      {resetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
        >
          <Card className="w-full max-w-md p-6 space-y-4 relative">
            <button
              type="button"
              onClick={() => setResetOpen(false)}
              aria-label="Close password reset"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div>
              <h2 id="reset-modal-title" className="text-lg font-bold text-white">
                Reset Your Password
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Enter your registered @gmail.com address to receive a 6-digit verification code.
              </p>
            </div>

            {resetError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
              >
                {resetError}
              </div>
            )}

            {resetMsg && (
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-2.5 text-xs text-cyan-200 space-y-1">
                <p>{resetMsg}</p>
                {devCode && (
                  <p className="font-mono text-sm font-bold text-white">
                    Verification Code: {devCode}
                  </p>
                )}
              </div>
            )}

            {resetStep === "request" && (
              <form onSubmit={handleRequestReset} className="space-y-4">
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Gmail Address
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <Button type="submit" disabled={resetLoading} className="w-full">
                  {resetLoading ? "Sending code..." : "Send Reset Code"}
                </Button>
              </form>
            )}

            {resetStep === "verify" && (
              <form onSubmit={handleConfirmReset} className="space-y-4">
                <div>
                  <label htmlFor="reset-code" className="block text-xs font-medium text-slate-300 mb-1.5">
                    6-Digit Reset Code
                  </label>
                  <input
                    id="reset-code"
                    type="text"
                    required
                    maxLength={6}
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    placeholder="123456"
                    className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm font-mono text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="reset-new-pw" className="block text-xs font-medium text-slate-300 mb-1.5">
                    New Password (8+ characters)
                  </label>
                  <input
                    id="reset-new-pw"
                    type="password"
                    required
                    minLength={8}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
                <Button type="submit" disabled={resetLoading} className="w-full">
                  {resetLoading ? "Updating..." : "Reset Password"}
                </Button>
              </form>
            )}

            {resetStep === "done" && (
              <Button type="button" onClick={() => setResetOpen(false)} className="w-full">
                Return to Log In
              </Button>
            )}
          </Card>
        </div>
      )}
    </>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050814] hero-glow px-4 py-12">
      <Suspense fallback={<div className="text-sm text-slate-400">Loading...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
