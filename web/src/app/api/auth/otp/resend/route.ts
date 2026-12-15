import { NextResponse } from "next/server";
import { jsonError, sanitizeEmail } from "@/lib/api-utils";
import { resendOtpChallenge } from "@/lib/db/store";
import { sendOtpEmail } from "@/lib/email";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`otp-resend:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return jsonError("Too many resend requests. Please try again later.", 429);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  const challengeId = typeof body.challengeId === "string" ? body.challengeId.trim() : "";
  const email = sanitizeEmail(body.email);
  const purpose = body.purpose === "signup" ? "signup" : body.purpose === "login" ? "login" : null;

  if (!challengeId || !email || !purpose) {
    return jsonError("Missing verification session details.", 400);
  }

  const result = resendOtpChallenge({ challengeId, email, purpose });
  if (!result.ok) {
    return jsonError(result.error, result.status);
  }

  const emailRes = await sendOtpEmail(email, result.code, purpose);
  if (!emailRes.sent && process.env.NODE_ENV === "production") {
    return jsonError(
      "Email delivery is not configured on this server. Please configure SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS.",
      503
    );
  }

  return NextResponse.json({
    ok: true,
    expiresAt: result.expiresAt,
    emailSent: emailRes.sent,
    ...(!emailRes.sent && process.env.NODE_ENV !== "production"
      ? { devOtpCode: result.code }
      : {}),
  });
}
