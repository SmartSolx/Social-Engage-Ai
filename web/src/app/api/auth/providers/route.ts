import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { listUserOAuthIdentities } from "@/lib/db/store";
import { listOAuthProviderStatuses } from "@/lib/oauth";

export async function GET(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const connected = listUserOAuthIdentities(ctx.user.id).map((i) => ({
      id: i.id,
      provider: i.provider,
      email: i.email,
      displayName: i.displayName,
      username: i.username,
      avatarUrl: i.avatarUrl,
      lastLoginAt: i.lastLoginAt,
      createdAt: i.createdAt,
    }));

    return jsonOk({
      ok: true,
      connected,
      available: listOAuthProviderStatuses(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
