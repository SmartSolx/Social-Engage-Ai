import { NextResponse } from "next/server";
import { createSessionCookieToken, SESSION_COOKIE_NAME, SESSION_TTL_SECONDS } from "@/lib/auth";
import { jsonError } from "@/lib/api-utils";
import { validateGmailAddress } from "@/lib/email-validation";
import { createUserAccount } from "@/lib/db/store";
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

  try {
    const profile = createUserAccount({ email, password, fullName });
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
      { status: 201 }
    );

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });

    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not create account.";
    return jsonError(message, 409);
  }
}
