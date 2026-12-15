import { NextResponse } from "next/server";
import { createSessionCookieToken, SESSION_COOKIE_NAME, SESSION_TTL_SECONDS } from "@/lib/auth";
import { jsonError, sanitizeEmail } from "@/lib/api-utils";
import {
  createUserAccountWithHash,
  findProfileByEmail,
  verifyOtpChallenge,
} from "@/lib/db/store";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`otp-verify:${ip}`, 25, 15 * 60 * 1000);
  if (!rl.allowed) {
    return jsonError("Too many verification attempts. Please try again later.", 429);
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
  const code = typeof body.code === "string" ? body.code.trim() : "";

  if (!challengeId || !email || !purpose) {
    return jsonError("Missing verification session details.", 400);
  }
  if (!/^\d{6}$/.test(code)) {
    return jsonError("Please enter a valid 6-digit numeric code.", 400);
  }

  const verified = verifyOtpChallenge({ challengeId, email, purpose, code });
  if (!verified.ok) {
    return jsonError(verified.error, verified.status);
  }

  let profile = findProfileByEmail(email);

  if (purpose === "signup") {
    if (profile) {
      return jsonError("An account with this email already exists.", 409);
    }
    if (!verified.challenge.pendingPasswordHash) {
      return jsonError("Signup session expired. Please register again.", 400);
    }
    profile = createUserAccountWithHash({
      email,
      passwordHash: verified.challenge.pendingPasswordHash,
      fullName: verified.challenge.pendingFullName || email.split("@")[0],
    });
  } else if (!profile) {
    return jsonError("Account not found.", 404);
  }

  const token = createSessionCookieToken(profile);
  const res = NextResponse.json(
    {
      ok: true,
      user: {
        id: profile.id,
        email: profile.email,
        fullName: profile.fullName,
        role: profile.role,
      },
    },
    { status: purpose === "signup" ? 201 : 200 }
  );

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return res;
}
