"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { OtpVerificationStep } from "@/components/OtpVerificationStep";
import { Button, Card } from "@/components/ui/primitives";
import { validateGmailAddress } from "@/lib/email-validation";

function SignUpForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/dashboard";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [otpChallenge, setOtpChallenge] = useState<{
    challengeId: string;
    email: string;
    devCode?: string;
  } | null>(null);

  const emailValidation = validateGmailAddress(email);
  const inlineEmailError =
    emailTouched && email.trim().length > 0 && !emailValidation.valid
      ? emailValidation.error || "Only valid @gmail.com addresses are allowed."
      : "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setEmailTouched(true);
    setError("");
    if (!emailValidation.valid) {
      setError(emailValidation.error || "Only valid @gmail.com addresses are allowed.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not create account.");
        return;
      }
      if (data.requiresOtp && data.challengeId) {
        setOtpChallenge({
          challengeId: data.challengeId,
          email: data.email || emailValidation.email,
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

  return (
    <Card className="w-full max-w-md p-8">
      <div className="text-center mb-6">
        <div className="flex justify-center mb-4">
          <BrandLogo size="lg" />
        </div>
        {!otpChallenge && (
          <>
            <h1 className="text-2xl font-bold text-white">Create Your Account</h1>
            <p className="mt-1 text-sm text-slate-400">
              Start free with 30 monthly AI comment generations
            </p>
          </>
        )}
      </div>

      {otpChallenge ? (
        <OtpVerificationStep
          challengeId={otpChallenge.challengeId}
          email={otpChallenge.email}
          purpose="signup"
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
          <label htmlFor="signup-name" className="block text-xs font-medium text-slate-300 mb-1.5">
            Full Name
          </label>
          <input
            id="signup-name"
            type="text"
            autoComplete="name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Alex Rivera"
            className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="signup-email" className="block text-xs font-medium text-slate-300 mb-1.5">
            Gmail Address (@gmail.com only)
          </label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            required
            aria-invalid={Boolean(inlineEmailError)}
            aria-describedby={inlineEmailError ? "signup-email-error" : undefined}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => setEmailTouched(true)}
            placeholder="you@gmail.com"
            className={`w-full rounded-xl border bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none ${
              inlineEmailError
                ? "border-rose-500/70 focus:border-rose-400"
                : "border-white/10 focus:border-cyan-400"
            }`}
          />
          {inlineEmailError && (
            <p id="signup-email-error" role="alert" className="mt-1.5 text-xs text-rose-400">
              {inlineEmailError}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="signup-password" className="block text-xs font-medium text-slate-300 mb-1.5">
            Password (8+ characters)
          </label>
          <input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "Creating account..." : "Start Free"}
        </Button>
      </form>

      <p className="mt-6 text-center text-xs text-slate-400">
        Already have an account?{" "}
        <Link href={`/login${nextUrl !== "/dashboard" ? `?next=${encodeURIComponent(nextUrl)}` : ""}`} className="text-cyan-400 hover:text-cyan-300 font-medium">
          Log In
        </Link>
      </p>
        </>
      )}
    </Card>
  );
}

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#050814] hero-glow px-4 py-12">
      <Suspense fallback={<div className="text-sm text-slate-400">Loading...</div>}>
        <SignUpForm />
      </Suspense>
    </div>
  );
}
