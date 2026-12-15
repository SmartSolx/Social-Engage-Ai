import { NextResponse } from "next/server";
import { isValidEmail, jsonError, sanitizeEmail } from "@/lib/api-utils";
import { verifyPassword } from "@/lib/crypto";
import { createOtpChallenge, findProfileByEmail } from "@/lib/db/store";
import { sendOtpEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`login:${ip}`, 20, 15 * 60 * 1000);
  if (!rl.allowed) {
    return jsonError("Too many login attempts. Please try again in a few minutes.", 429, {
      retryAfterSeconds: rl.retryAfterSeconds,
    });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  const email = sanitizeEmail(body.email);
  const password = typeof body.password === "string" ? body.password : "";

  if (!isValidEmail(email) || !password) {
    return jsonError("Email and password are required.", 400);
  }

  const profile = findProfileByEmail(email);
  if (!profile || !verifyPassword(password, profile.passwordHash)) {
    return jsonError("Invalid email or password.", 401);
  }

  const challenge = createOtpChallenge({
    email: profile.email,
    purpose: "login",
  });

  const emailRes = await sendOtpEmail(profile.email, challenge.code, "login");
  if (!emailRes.sent && process.env.NODE_ENV === "production") {
    return jsonError(
      "Email delivery is not configured on this server. Please configure SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS.",
      503
    );
  }

  return NextResponse.json({
    ok: true,
    requiresOtp: true,
    purpose: "login",
    challengeId: challenge.challengeId,
    email: profile.email,
    expiresAt: challenge.expiresAt,
    emailSent: emailRes.sent,
    ...(!emailRes.sent && process.env.NODE_ENV !== "production"
      ? { devOtpCode: challenge.code }
      : {}),
  });
}
