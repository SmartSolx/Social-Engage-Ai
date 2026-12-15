import { cookies } from "next/headers";
import { signToken, verifyToken } from "@/lib/crypto";
import {
  findProfileById,
  getUserSubscription,
  isExtensionDeviceActive,
} from "@/lib/db/store";
import type { Profile, UserSubscription } from "@/lib/db/types";

export const SESSION_COOKIE_NAME = "se_session";
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days
export const EXTENSION_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days (short-lived vs permanent key)

export interface AuthenticatedContext {
  user: Profile;
  subscription: UserSubscription;
  authType: "session" | "extension";
  deviceId?: string;
}

export function createSessionCookieToken(user: Profile): string {
  return signToken(
    { sub: user.id, type: "session", role: user.role },
    SESSION_TTL_SECONDS
  );
}

export function createExtensionAccessToken(user: Profile, deviceId: string): string {
  return signToken(
    { sub: user.id, type: "extension", deviceId, role: user.role },
    EXTENSION_TOKEN_TTL_SECONDS
  );
}

export async function getSessionContext(request?: Request): Promise<AuthenticatedContext | null> {
  // 1. Check Authorization: Bearer <token> (for Chrome Extension or API calls)
  if (request) {
    const authHeader = request.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice(7).trim();
      const payload = verifyToken(token);
      if (payload && payload.type === "extension") {
        if (!isExtensionDeviceActive(payload.sub, payload.deviceId)) {
          return null;
        }
        const user = findProfileById(payload.sub);
        if (!user) return null;
        const subscription = getUserSubscription(user.id);
        return {
          user,
          subscription,
          authType: "extension",
          deviceId: payload.deviceId,
        };
      }
    }
  }

  // 2. Check HTTP-only session cookie
  const cookieStore = await cookies();
  const cookieToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!cookieToken) return null;

  const payload = verifyToken(cookieToken);
  if (!payload || payload.type !== "session") return null;

  const user = findProfileById(payload.sub);
  if (!user) return null;

  const subscription = getUserSubscription(user.id);
  return {
    user,
    subscription,
    authType: "session",
  };
}

export async function requireAuthenticatedUser(request?: Request): Promise<AuthenticatedContext> {
  const ctx = await getSessionContext(request);
  if (!ctx) {
    throw new AuthError("Authentication required.", 401);
  }
  return ctx;
}

export async function requireAdminUser(request?: Request): Promise<AuthenticatedContext> {
  const ctx = await requireAuthenticatedUser(request);
  if (ctx.user.role !== "admin") {
    throw new AuthError("Administrator access required.", 403);
  }
  return ctx;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}
