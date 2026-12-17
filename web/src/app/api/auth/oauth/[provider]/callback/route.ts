import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  createSessionCookieToken,
  getSessionContext,
  SESSION_COOKIE_NAME,
  SESSION_TTL_SECONDS,
} from "@/lib/auth";
import { resolveOAuthUser } from "@/lib/db/store";
import {
  exchangeCodeAndFetchProfile,
  getAppBaseUrl,
  isValidOAuthProvider,
  OAUTH_TX_COOKIE,
  verifyOAuthTransaction,
} from "@/lib/oauth";

function errorRedirect(baseUrl: string, targetPath: string, message: string) {
  const res = NextResponse.redirect(
    `${baseUrl}${targetPath}?error=${encodeURIComponent(message)}`
  );
  res.cookies.set(OAUTH_TX_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const baseUrl = getAppBaseUrl(req);
  const url = new URL(req.url);

  const cookieStore = await cookies();
  const txRaw = cookieStore.get(OAUTH_TX_COOKIE)?.value;
  const tx = verifyOAuthTransaction(txRaw);
  const fallbackPage = tx?.linkToUserId ? "/dashboard/settings" : "/login";

  if (!isValidOAuthProvider(provider)) {
    return errorRedirect(baseUrl, "/login", "Unsupported authentication provider.");
  }

  const providerError = url.searchParams.get("error");
  if (providerError) {
    const desc =
      url.searchParams.get("error_description") ||
      (providerError === "access_denied"
        ? "Sign-in was cancelled."
        : `Authentication failed (${providerError}).`);
    return errorRedirect(baseUrl, fallbackPage, desc);
  }

  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (!tx || tx.provider !== provider || !state || tx.state !== state || !code) {
    return errorRedirect(
      baseUrl,
      fallbackPage,
      "Invalid or expired authentication state. Please try signing in again."
    );
  }

  if (tx.linkToUserId) {
    const currentSession = await getSessionContext(req);
    if (!currentSession || currentSession.user.id !== tx.linkToUserId) {
      return errorRedirect(
        baseUrl,
        "/login",
        "Your session changed during provider linking. Please sign in again."
      );
    }
  }

  try {
    const oauthProfile = await exchangeCodeAndFetchProfile({
      provider,
      code,
      baseUrl,
      codeVerifier: tx.codeVerifier,
    });

    const resolved = resolveOAuthUser({
      provider: oauthProfile.provider,
      providerUserId: oauthProfile.providerUserId,
      email: oauthProfile.email,
      emailVerified: oauthProfile.emailVerified,
      fullName: oauthProfile.fullName,
      avatarUrl: oauthProfile.avatarUrl,
      username: oauthProfile.username,
      linkToUserId: tx.linkToUserId,
    });

    if (!resolved.ok) {
      return errorRedirect(baseUrl, fallbackPage, resolved.error);
    }

    const sessionToken = createSessionCookieToken(resolved.profile);
    const destination = tx.next.startsWith("/") ? tx.next : "/dashboard";
    const res = NextResponse.redirect(`${baseUrl}${destination}`);

    res.cookies.set(OAUTH_TX_COOKIE, "", { path: "/", maxAge: 0 });
    res.cookies.set(SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });

    return res;
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Could not complete social authentication.";
    return errorRedirect(baseUrl, fallbackPage, msg);
  }
}
