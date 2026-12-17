import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/auth";
import {
  buildAuthorizationUrl,
  createPkcePair,
  getAppBaseUrl,
  getOAuthCredentials,
  isValidOAuthProvider,
  OAUTH_TX_COOKIE,
  signOAuthTransaction,
} from "@/lib/oauth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

function safeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/dashboard";
  }
  return raw;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const baseUrl = getAppBaseUrl(req);
  const url = new URL(req.url);
  const nextPath = safeRedirectPath(url.searchParams.get("next"));
  const wantsLink = url.searchParams.get("link") === "1";

  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`oauth-init:${ip}`, 30, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.redirect(
      `${baseUrl}/login?error=${encodeURIComponent("Too many sign-in attempts. Please wait a few minutes.")}`
    );
  }

  if (!isValidOAuthProvider(provider)) {
    return NextResponse.redirect(
      `${baseUrl}/login?error=${encodeURIComponent("Unsupported authentication provider.")}`
    );
  }

  const creds = getOAuthCredentials(provider);
  if (!creds.configured) {
    const providerLabel = provider === "x" ? "X" : provider.charAt(0).toUpperCase() + provider.slice(1);
    const targetPage = wantsLink ? "/dashboard/settings" : "/login";
    return NextResponse.redirect(
      `${baseUrl}${targetPage}?error=${encodeURIComponent(
        `${providerLabel} OAuth is not configured yet on this server. Add the ${providerLabel} client credentials in your environment variables.`
      )}`
    );
  }

  let linkToUserId: string | undefined;
  if (wantsLink) {
    const session = await getSessionContext(req);
    if (!session) {
      return NextResponse.redirect(
        `${baseUrl}/login?error=${encodeURIComponent("Please sign in before linking another provider.")}`
      );
    }
    linkToUserId = session.user.id;
  }

  const state = crypto.randomBytes(24).toString("base64url");
  const { codeVerifier, codeChallenge } = createPkcePair();

  const txToken = signOAuthTransaction({
    state,
    provider,
    codeVerifier,
    next: nextPath,
    linkToUserId,
    exp: Math.floor(Date.now() / 1000) + 300, // 5 minutes
  });

  const authUrl = buildAuthorizationUrl({
    provider,
    baseUrl,
    state,
    codeChallenge,
  });

  const res = NextResponse.redirect(authUrl);
  res.cookies.set(OAUTH_TX_COOKIE, txToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 300,
  });
  return res;
}
