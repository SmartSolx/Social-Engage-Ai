import { NextResponse } from "next/server";
import { createSessionCookieToken, SESSION_COOKIE_NAME, SESSION_TTL_SECONDS } from "@/lib/auth";
import { isValidEmail, jsonError, sanitizeEmail } from "@/lib/api-utils";
import { verifyPassword } from "@/lib/crypto";
import { findProfileByEmail } from "@/lib/db/store";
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

  const token = createSessionCookieToken(profile);
  const res = NextResponse.json({
    ok: true,
    user: {
      id: profile.id,
      email: profile.email,
      fullName: profile.fullName,
      role: profile.role,
    },
  });

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return res;
}
