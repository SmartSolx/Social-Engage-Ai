import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api-utils";
import { hashPassword } from "@/lib/crypto";
import { createOtpChallenge, findProfileByEmail } from "@/lib/db/store";
import { sendOtpEmail } from "@/lib/email";
import { validateGmailAddress } from "@/lib/email-validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`register:${ip}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) {
    return jsonError("Too many registration attempts. Please try again later.", 429, {
      retryAfterSeconds: rl.retryAfterSeconds,
    });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  const emailCheck = validateGmailAddress(body.email);
  const email = emailCheck.email;
  const password = typeof body.password === "string" ? body.password : "";
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";

  if (!emailCheck.valid) {
    return jsonError(emailCheck.error || "Only @gmail.com addresses are allowed.", 400);
  }
  if (password.length < 8) {
    return jsonError("Password must be at least 8 characters long.", 400);
  }
  if (fullName.length > 100) {
    return jsonError("Full name must be 100 characters or fewer.", 400);
  }

  if (findProfileByEmail(email)) {
    return jsonError("An account with this email already exists.", 409);
  }

  const challenge = createOtpChallenge({
    email,
    purpose: "signup",
    pendingFullName: fullName || email.split("@")[0],
    pendingPasswordHash: hashPassword(password),
  });

  const emailRes = await sendOtpEmail(email, challenge.code, "signup");
  if (!emailRes.sent && process.env.NODE_ENV === "production") {
    return jsonError(
      "Email delivery is not configured on this server. Please configure SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS.",
      503
    );
  }

  return NextResponse.json(
    {
      ok: true,
      requiresOtp: true,
      purpose: "signup",
      challengeId: challenge.challengeId,
      email,
      expiresAt: challenge.expiresAt,
      emailSent: emailRes.sent,
      ...(!emailRes.sent && process.env.NODE_ENV !== "production"
        ? { devOtpCode: challenge.code }
        : {}),
    },
    { status: 200 }
  );
}
