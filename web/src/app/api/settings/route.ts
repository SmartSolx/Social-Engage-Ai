import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { encryptSecret, maskApiKey } from "@/lib/crypto";
import { getUserSettings, updateUserSettings } from "@/lib/db/store";
import type { AIProviderId } from "@/lib/db/types";

const VALID_PROVIDERS = new Set<AIProviderId>([
  "groq",
  "gemini",
  "openrouter",
  "cloudflare",
  "custom",
]);

function serializeSafeSettings(s: ReturnType<typeof getUserSettings>) {
  return {
    id: s.id,
    preferredProvider: s.preferredProvider,
    preferredModel: s.preferredModel,
    hasApiKey: Boolean(s.encryptedApiKey),
    apiKeyHint: s.apiKeyHint,
    cloudflareAccountId: s.cloudflareAccountId,
    cloudflareEmail: s.cloudflareEmail,
    customEndpoint: s.customEndpoint,
    enabledLinkedIn: s.enabledLinkedIn,
    enabledFacebook: s.enabledFacebook,
    enabledX: s.enabledX,
    updatedAt: s.updatedAt,
  };
}

export async function GET(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const settings = getUserSettings(ctx.user.id);
    return jsonOk({ ok: true, settings: serializeSafeSettings(settings) });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const body = (await req.json()) as Record<string, unknown>;

    const updates: Parameters<typeof updateUserSettings>[1] = {};

    if (typeof body.preferredProvider === "string") {
      if (!VALID_PROVIDERS.has(body.preferredProvider as AIProviderId)) {
        return jsonError("Unsupported AI provider.", 400);
      }
      updates.preferredProvider = body.preferredProvider as AIProviderId;
    }

    if (typeof body.preferredModel === "string") {
      updates.preferredModel = body.preferredModel.trim().slice(0, 120);
    }
    if (typeof body.cloudflareAccountId === "string") {
      updates.cloudflareAccountId = body.cloudflareAccountId.trim().slice(0, 100);
    }
    if (typeof body.cloudflareEmail === "string") {
      updates.cloudflareEmail = body.cloudflareEmail.trim().slice(0, 120);
    }
    if (typeof body.customEndpoint === "string") {
      const endpoint = body.customEndpoint.trim();
      if (endpoint && !/^https?:\/\//i.test(endpoint)) {
        return jsonError("Custom endpoint must start with http:// or https://.", 400);
      }
      updates.customEndpoint = endpoint.slice(0, 300);
    }

    if (typeof body.enabledLinkedIn === "boolean") {
      updates.enabledLinkedIn = body.enabledLinkedIn;
    }
    if (typeof body.enabledFacebook === "boolean") {
      updates.enabledFacebook = body.enabledFacebook;
    }
    if (typeof body.enabledX === "boolean") {
      updates.enabledX = body.enabledX;
    }

    // Only update encrypted API key if explicitly provided (or cleared via clearApiKey: true)
    if (body.clearApiKey === true) {
      updates.encryptedApiKey = "";
      updates.apiKeyHint = "";
    } else if (typeof body.apiKey === "string" && body.apiKey.trim().length > 0) {
      const rawKey = body.apiKey.trim();
      updates.encryptedApiKey = encryptSecret(rawKey);
      updates.apiKeyHint = maskApiKey(rawKey);
    }

    const updated = updateUserSettings(ctx.user.id, updates);
    return jsonOk({ ok: true, settings: serializeSafeSettings(updated) });
  } catch (err) {
    return handleApiError(err);
  }
}
