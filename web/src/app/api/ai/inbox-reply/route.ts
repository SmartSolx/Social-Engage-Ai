import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { decryptSecret } from "@/lib/crypto";
import {
  generateInboxReplyWithProvider,
  resolveServerEnvApiKey,
  type InboxReplyTone,
} from "@/lib/ai/providers";
import {
  getUserSettings,
  getUserUsageSummary,
  getWritingPersona,
  recordGenerationAndUsage,
} from "@/lib/db/store";
import { checkRateLimit } from "@/lib/rate-limit";
import type { SocialPlatform } from "@/lib/tones";

const VALID_PLATFORMS = new Set<SocialPlatform>(["linkedin", "facebook", "x"]);
const VALID_REPLY_TONES = new Set<InboxReplyTone>([
  "professional",
  "friendly",
  "concise",
  "follow_up",
  "decline",
]);

export async function handleInboxReplyRequest(
  req: Request,
  source: "web" | "extension"
) {
  const ctx = await requireAuthenticatedUser(req);

  const rl = checkRateLimit(`inbox-reply:${ctx.user.id}`, 30, 60 * 1000);
  if (!rl.allowed) {
    return jsonError("Rate limit exceeded. Please wait a few seconds.", 429, {
      retryAfterSeconds: rl.retryAfterSeconds,
    });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  const platform = (typeof body.platform === "string" ? body.platform : "linkedin") as SocialPlatform;
  const tone = (typeof body.tone === "string" ? body.tone : "professional") as InboxReplyTone;
  const incomingMessage =
    typeof body.incomingMessage === "string" ? body.incomingMessage.trim() : "";
  const senderName =
    typeof body.senderName === "string" ? body.senderName.trim().slice(0, 120) : "";
  const contextNotes =
    typeof body.contextNotes === "string" ? body.contextNotes.trim().slice(0, 500) : "";

  if (!VALID_PLATFORMS.has(platform)) {
    return jsonError("Unsupported platform.", 400);
  }
  if (!VALID_REPLY_TONES.has(tone)) {
    return jsonError("Unsupported reply tone.", 400);
  }
  if (!incomingMessage || incomingMessage.length < 3) {
    return jsonError("Please paste the incoming inbox message.", 400);
  }
  if (incomingMessage.length > 5000) {
    return jsonError("Incoming message must be 5,000 characters or fewer.", 400);
  }

  const usage = getUserUsageSummary(ctx.user.id);
  if (usage.isLimitReached) {
    return jsonError(
      `Monthly generation limit reached (${usage.used}/${usage.limit} on ${usage.planName} plan). Upgrade your plan to continue.`,
      403,
      { code: "LIMIT_REACHED", usage }
    );
  }

  const settings = getUserSettings(ctx.user.id);
  const persona = getWritingPersona(ctx.user.id);
  const userApiKey = decryptSecret(settings.encryptedApiKey);
  const effectiveKey = userApiKey || resolveServerEnvApiKey(settings.preferredProvider);

  const result = await generateInboxReplyWithProvider({
    credentials: {
      provider: settings.preferredProvider,
      apiKey: effectiveKey,
      model: settings.preferredModel,
      cloudflareAccountId: settings.cloudflareAccountId,
      cloudflareEmail: settings.cloudflareEmail,
      customEndpoint: settings.customEndpoint,
    },
    platform,
    incomingMessage,
    senderName,
    contextNotes,
    tone,
    persona,
  });

  const recorded = recordGenerationAndUsage({
    userId: ctx.user.id,
    platform,
    tone: "supportive",
    postAuthor: senderName,
    inputContent: `[INBOX] ${incomingMessage.slice(0, 2400)}`,
    replyToContent: contextNotes,
    generatedContent: result.comment,
    provider: result.provider,
    model: result.model,
    mode: result.mode,
    source,
  });

  return jsonOk({
    ok: true,
    reply: result.comment,
    mode: result.mode,
    provider: result.provider,
    model: result.model,
    generation: recorded.generation,
    usage: recorded.usage,
  });
}

export async function POST(req: Request) {
  try {
    return await handleInboxReplyRequest(req, "web");
  } catch (err) {
    return handleApiError(err);
  }
}
