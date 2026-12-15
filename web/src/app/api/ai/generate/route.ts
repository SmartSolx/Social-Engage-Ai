import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { decryptSecret } from "@/lib/crypto";
import { generateCommentWithProvider, resolveServerEnvApiKey } from "@/lib/ai/providers";
import {
  getUserSettings,
  getUserUsageSummary,
  getWritingPersona,
  recordGenerationAndUsage,
} from "@/lib/db/store";
import { checkRateLimit } from "@/lib/rate-limit";
import { TONES, type SocialPlatform, type ToneId } from "@/lib/tones";

const VALID_PLATFORMS = new Set<SocialPlatform>(["linkedin", "facebook", "x"]);
const VALID_TONES = new Set<ToneId>(TONES.map((t) => t.id));

export async function handleGenerateRequest(req: Request, source: "web" | "extension") {
  const ctx = await requireAuthenticatedUser(req);

  const rl = checkRateLimit(`generate:${ctx.user.id}`, 30, 60 * 1000);
  if (!rl.allowed) {
    return jsonError("Rate limit exceeded. Please wait a few seconds before generating again.", 429, {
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
  const tone = (typeof body.tone === "string" ? body.tone : "insightful") as ToneId;
  const postText = typeof body.postText === "string" ? body.postText.trim() : "";
  const postAuthor = typeof body.postAuthor === "string" ? body.postAuthor.trim().slice(0, 120) : "";
  const replyToText = typeof body.replyToText === "string" ? body.replyToText.trim().slice(0, 800) : "";
  const replyToAuthor = typeof body.replyToAuthor === "string" ? body.replyToAuthor.trim().slice(0, 120) : "";

  if (!VALID_PLATFORMS.has(platform)) {
    return jsonError("Unsupported platform. Choose linkedin, facebook, or x.", 400);
  }
  if (!VALID_TONES.has(tone)) {
    return jsonError("Unsupported writing tone.", 400);
  }
  if (!postText || postText.length < 5) {
    return jsonError("Please provide post content (at least 5 characters).", 400);
  }
  if (postText.length > 5000) {
    return jsonError("Post content must be 5,000 characters or fewer.", 400);
  }

  // Enforce centralized subscription limit
  const usage = getUserUsageSummary(ctx.user.id);
  if (usage.isLimitReached) {
    return jsonError(
      `Monthly generation limit reached (${usage.used}/${usage.limit} on ${usage.planName} plan). Upgrade your plan to continue.`,
      403,
      { code: "LIMIT_REACHED", usage }
    );
  }

  if (!usage.allowedTones.includes(tone)) {
    return jsonError(
      `The "${tone}" tone is not included in your current ${usage.planName} plan.`,
      403,
      { code: "TONE_RESTRICTED", usage }
    );
  }

  const settings = getUserSettings(ctx.user.id);
  const persona = getWritingPersona(ctx.user.id);
  const userApiKey = decryptSecret(settings.encryptedApiKey);
  const effectiveKey = userApiKey || resolveServerEnvApiKey(settings.preferredProvider);

  const result = await generateCommentWithProvider({
    credentials: {
      provider: settings.preferredProvider,
      apiKey: effectiveKey,
      model: settings.preferredModel,
      cloudflareAccountId: settings.cloudflareAccountId,
      cloudflareEmail: settings.cloudflareEmail,
      customEndpoint: settings.customEndpoint,
    },
    context: {
      platform,
      postText,
      author: postAuthor,
      replyToText,
      replyToAuthor,
    },
    toneId: tone,
    persona,
  });

  const recorded = recordGenerationAndUsage({
    userId: ctx.user.id,
    platform,
    tone,
    postAuthor,
    inputContent: postText.slice(0, 2500),
    replyToContent: replyToText,
    generatedContent: result.comment,
    provider: result.provider,
    model: result.model,
    mode: result.mode,
    source,
  });

  return jsonOk({
    ok: true,
    comment: result.comment,
    mode: result.mode,
    provider: result.provider,
    model: result.model,
    generation: recorded.generation,
    usage: recorded.usage,
  });
}

export async function POST(req: Request) {
  try {
    return await handleGenerateRequest(req, "web");
  } catch (err) {
    return handleApiError(err);
  }
}
