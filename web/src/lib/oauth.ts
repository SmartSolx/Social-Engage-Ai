import crypto from "node:crypto";
import type { OAuthProviderId } from "@/lib/db/types";

export const OAUTH_TX_COOKIE = "se_oauth_tx";
export const OAUTH_PROVIDERS: OAuthProviderId[] = ["google", "linkedin", "facebook", "x"];

export interface OAuthProviderMeta {
  id: OAuthProviderId;
  name: string;
  configured: boolean;
  envHint: string;
}

export interface OAuthUserProfile {
  provider: OAuthProviderId;
  providerUserId: string;
  email?: string;
  emailVerified?: boolean;
  fullName?: string;
  avatarUrl?: string;
  username?: string;
}

export interface OAuthTransaction {
  state: string;
  provider: OAuthProviderId;
  codeVerifier: string;
  next: string;
  linkToUserId?: string;
  exp: number;
}

function getTxSecret(): string {
  return (
    process.env.APP_AUTH_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    crypto
      .createHash("sha256")
      .update(`social-engage-ai-oauth-dev-${process.cwd()}`)
      .digest("hex")
  );
}

export function isValidOAuthProvider(value: string): value is OAuthProviderId {
  return OAUTH_PROVIDERS.includes(value as OAuthProviderId);
}

export function getOAuthCredentials(provider: OAuthProviderId): {
  clientId: string;
  clientSecret: string;
  configured: boolean;
} {
  switch (provider) {
    case "google": {
      const clientId = (process.env.GOOGLE_CLIENT_ID || "").trim();
      const clientSecret = (process.env.GOOGLE_CLIENT_SECRET || "").trim();
      return { clientId, clientSecret, configured: Boolean(clientId && clientSecret) };
    }
    case "linkedin": {
      const clientId = (process.env.LINKEDIN_CLIENT_ID || "").trim();
      const clientSecret = (process.env.LINKEDIN_CLIENT_SECRET || "").trim();
      return { clientId, clientSecret, configured: Boolean(clientId && clientSecret) };
    }
    case "facebook": {
      const clientId = (process.env.FACEBOOK_APP_ID || "").trim();
      const clientSecret = (process.env.FACEBOOK_APP_SECRET || "").trim();
      return { clientId, clientSecret, configured: Boolean(clientId && clientSecret) };
    }
    case "x": {
      const clientId = (process.env.X_CLIENT_ID || "").trim();
      const clientSecret = (process.env.X_CLIENT_SECRET || "").trim();
      return { clientId, clientSecret, configured: Boolean(clientId) };
    }
  }
}

export function listOAuthProviderStatuses(): OAuthProviderMeta[] {
  return [
    {
      id: "google",
      name: "Google",
      configured: getOAuthCredentials("google").configured,
      envHint: "GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET",
    },
    {
      id: "linkedin",
      name: "LinkedIn",
      configured: getOAuthCredentials("linkedin").configured,
      envHint: "LINKEDIN_CLIENT_ID & LINKEDIN_CLIENT_SECRET",
    },
    {
      id: "facebook",
      name: "Facebook",
      configured: getOAuthCredentials("facebook").configured,
      envHint: "FACEBOOK_APP_ID & FACEBOOK_APP_SECRET",
    },
    {
      id: "x",
      name: "X",
      configured: getOAuthCredentials("x").configured,
      envHint: "X_CLIENT_ID (and X_CLIENT_SECRET for confidential clients)",
    },
  ];
}

export function getAppBaseUrl(request: Request): string {
  const envUrl = (process.env.NEXT_PUBLIC_APP_URL || "").trim().replace(/\/+$/, "");
  if (envUrl) return envUrl;
  const url = new URL(request.url);
  return `${url.protocol}//${url.host}`;
}

export function getRedirectUri(baseUrl: string, provider: OAuthProviderId): string {
  return `${baseUrl}/api/auth/oauth/${provider}/callback`;
}

export function createPkcePair(): { codeVerifier: string; codeChallenge: string } {
  const codeVerifier = crypto.randomBytes(32).toString("base64url");
  const codeChallenge = crypto.createHash("sha256").update(codeVerifier).digest("base64url");
  return { codeVerifier, codeChallenge };
}

export function signOAuthTransaction(tx: OAuthTransaction): string {
  const body = Buffer.from(JSON.stringify(tx)).toString("base64url");
  const sig = crypto.createHmac("sha256", getTxSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifyOAuthTransaction(raw: string | undefined): OAuthTransaction | null {
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac("sha256", getTxSecret()).update(body).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as OAuthTransaction;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function buildAuthorizationUrl(params: {
  provider: OAuthProviderId;
  baseUrl: string;
  state: string;
  codeChallenge: string;
}): string {
  const { provider, baseUrl, state, codeChallenge } = params;
  const { clientId } = getOAuthCredentials(provider);
  const redirectUri = getRedirectUri(baseUrl, provider);

  switch (provider) {
    case "google": {
      const u = new URL("https://accounts.google.com/o/oauth2/v2/auth");
      u.searchParams.set("client_id", clientId);
      u.searchParams.set("redirect_uri", redirectUri);
      u.searchParams.set("response_type", "code");
      u.searchParams.set("scope", "openid email profile");
      u.searchParams.set("state", state);
      u.searchParams.set("code_challenge", codeChallenge);
      u.searchParams.set("code_challenge_method", "S256");
      u.searchParams.set("access_type", "online");
      u.searchParams.set("prompt", "select_account");
      return u.toString();
    }
    case "linkedin": {
      const u = new URL("https://www.linkedin.com/oauth/v2/authorization");
      u.searchParams.set("response_type", "code");
      u.searchParams.set("client_id", clientId);
      u.searchParams.set("redirect_uri", redirectUri);
      u.searchParams.set("scope", "openid profile email");
      u.searchParams.set("state", state);
      return u.toString();
    }
    case "facebook": {
      const u = new URL("https://www.facebook.com/v20.0/dialog/oauth");
      u.searchParams.set("client_id", clientId);
      u.searchParams.set("redirect_uri", redirectUri);
      u.searchParams.set("state", state);
      u.searchParams.set("scope", "public_profile,email");
      u.searchParams.set("response_type", "code");
      return u.toString();
    }
    case "x": {
      const u = new URL("https://twitter.com/i/oauth2/authorize");
      u.searchParams.set("response_type", "code");
      u.searchParams.set("client_id", clientId);
      u.searchParams.set("redirect_uri", redirectUri);
      u.searchParams.set("scope", "users.read tweet.read");
      u.searchParams.set("state", state);
      u.searchParams.set("code_challenge", codeChallenge);
      u.searchParams.set("code_challenge_method", "S256");
      return u.toString();
    }
  }
}

export async function exchangeCodeAndFetchProfile(params: {
  provider: OAuthProviderId;
  code: string;
  baseUrl: string;
  codeVerifier: string;
}): Promise<OAuthUserProfile> {
  const { provider, code, baseUrl, codeVerifier } = params;
  const { clientId, clientSecret } = getOAuthCredentials(provider);
  const redirectUri = getRedirectUri(baseUrl, provider);

  switch (provider) {
    case "google": {
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          code_verifier: codeVerifier,
          grant_type: "authorization_code",
          redirect_uri: redirectUri,
        }),
      });
      const tokenData = (await tokenRes.json().catch(() => ({}))) as {
        access_token?: string;
        error_description?: string;
        error?: string;
      };
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new Error(
          tokenData.error_description || tokenData.error || "Google token exchange failed."
        );
      }

      const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const userData = (await userRes.json().catch(() => ({}))) as {
        sub?: string;
        email?: string;
        email_verified?: boolean;
        name?: string;
        picture?: string;
      };
      if (!userRes.ok || !userData.sub) {
        throw new Error("Failed to fetch verified Google user profile.");
      }
      return {
        provider: "google",
        providerUserId: userData.sub,
        email: userData.email,
        emailVerified: Boolean(userData.email_verified),
        fullName: userData.name,
        avatarUrl: userData.picture,
      };
    }

    case "linkedin": {
      const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: redirectUri,
          client_id: clientId,
          client_secret: clientSecret,
        }),
      });
      const tokenData = (await tokenRes.json().catch(() => ({}))) as {
        access_token?: string;
        error_description?: string;
        error?: string;
      };
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new Error(
          tokenData.error_description || tokenData.error || "LinkedIn token exchange failed."
        );
      }

      const userRes = await fetch("https://api.linkedin.com/v2/userinfo", {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const userData = (await userRes.json().catch(() => ({}))) as {
        sub?: string;
        email?: string;
        email_verified?: boolean;
        name?: string;
        picture?: string;
      };
      if (!userRes.ok || !userData.sub) {
        throw new Error("Failed to fetch LinkedIn user profile.");
      }
      return {
        provider: "linkedin",
        providerUserId: userData.sub,
        email: userData.email,
        emailVerified: Boolean(userData.email_verified),
        fullName: userData.name,
        avatarUrl: userData.picture,
      };
    }

    case "facebook": {
      const tokenUrl = new URL("https://graph.facebook.com/v20.0/oauth/access_token");
      tokenUrl.searchParams.set("client_id", clientId);
      tokenUrl.searchParams.set("client_secret", clientSecret);
      tokenUrl.searchParams.set("redirect_uri", redirectUri);
      tokenUrl.searchParams.set("code", code);

      const tokenRes = await fetch(tokenUrl.toString());
      const tokenData = (await tokenRes.json().catch(() => ({}))) as {
        access_token?: string;
        error?: { message?: string };
      };
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new Error(tokenData.error?.message || "Facebook token exchange failed.");
      }

      const userUrl = new URL("https://graph.facebook.com/v20.0/me");
      userUrl.searchParams.set("fields", "id,name,email,picture.type(large)");
      userUrl.searchParams.set("access_token", tokenData.access_token);

      const userRes = await fetch(userUrl.toString());
      const userData = (await userRes.json().catch(() => ({}))) as {
        id?: string;
        name?: string;
        email?: string;
        picture?: { data?: { url?: string } };
      };
      if (!userRes.ok || !userData.id) {
        throw new Error("Failed to fetch Facebook user profile.");
      }
      return {
        provider: "facebook",
        providerUserId: userData.id,
        email: userData.email,
        emailVerified: Boolean(userData.email),
        fullName: userData.name,
        avatarUrl: userData.picture?.data?.url,
      };
    }

    case "x": {
      const headers: Record<string, string> = {
        "Content-Type": "application/x-www-form-urlencoded",
      };
      const formBody = new URLSearchParams({
        code,
        grant_type: "authorization_code",
        redirect_uri: redirectUri,
        code_verifier: codeVerifier,
      });

      if (clientSecret) {
        const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
        headers.Authorization = `Basic ${basic}`;
      } else {
        formBody.set("client_id", clientId);
      }

      const tokenRes = await fetch("https://api.twitter.com/2/oauth2/token", {
        method: "POST",
        headers,
        body: formBody,
      });
      const tokenData = (await tokenRes.json().catch(() => ({}))) as {
        access_token?: string;
        error_description?: string;
        error?: string;
      };
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new Error(
          tokenData.error_description || tokenData.error || "X token exchange failed."
        );
      }

      const userRes = await fetch(
        "https://api.twitter.com/2/users/me?user.fields=profile_image_url,name,username",
        {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        }
      );
      const userData = (await userRes.json().catch(() => ({}))) as {
        data?: {
          id?: string;
          name?: string;
          username?: string;
          profile_image_url?: string;
        };
      };
      if (!userRes.ok || !userData.data?.id) {
        throw new Error("Failed to fetch X user profile.");
      }
      return {
        provider: "x",
        providerUserId: userData.data.id,
        fullName: userData.data.name,
        username: userData.data.username,
        avatarUrl: userData.data.profile_image_url,
        emailVerified: false,
      };
    }
  }
}
