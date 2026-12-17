import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { unlinkOAuthIdentity } from "@/lib/db/store";
import { isValidOAuthProvider } from "@/lib/oauth";

export async function DELETE(
  req: Request,
  context: { params: Promise<{ provider: string }> }
) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const { provider } = await context.params;
    if (!isValidOAuthProvider(provider)) {
      return jsonError("Unsupported provider.", 400);
    }

    const res = unlinkOAuthIdentity(ctx.user.id, provider);
    if (!res.ok) {
      return jsonError(res.error || "Could not disconnect provider.", 400);
    }

    return jsonOk({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
