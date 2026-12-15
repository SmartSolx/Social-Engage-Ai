import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { decryptSecret } from "@/lib/crypto";
import { generateCommentWithProvider, resolveServerEnvApiKey } from "@/lib/ai/providers";
import { getUserSettings, getWritingPersona } from "@/lib/db/store";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const rl = checkRateLimit(`test-ai:${ctx.user.id}`, 10, 60 * 1000);
    if (!rl.allowed) {
      return jsonOk(
        { ok: false, error: "Too many test requests. Please wait a minute." },
        429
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
        platform: "linkedin",
        author: "Alex Rivera",
        postText:
          "We cut our onboarding steps from 7 down to 2 and activation jumped 34% in two weeks. Friction hides in places teams stop questioning.",
      },
      toneId: "insightful",
      persona,
    });

    return jsonOk({
      ok: true,
      comment: result.comment,
      mode: result.mode,
      provider: result.provider,
      model: result.model,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
