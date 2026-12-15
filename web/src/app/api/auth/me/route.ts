import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import {
  getUserUsageSummary,
  listExtensionDevices,
  updateProfile,
} from "@/lib/db/store";

export async function GET(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const usage = getUserUsageSummary(ctx.user.id);
    const devices = listExtensionDevices(ctx.user.id);

    return jsonOk({
      ok: true,
      user: {
        id: ctx.user.id,
        email: ctx.user.email,
        fullName: ctx.user.fullName,
        avatarUrl: ctx.user.avatarUrl,
        role: ctx.user.role,
        createdAt: ctx.user.createdAt,
      },
      subscription: ctx.subscription,
      usage,
      extensionDevices: devices,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const body = (await req.json()) as { fullName?: string };
    const updated = updateProfile(ctx.user.id, {
      fullName: typeof body.fullName === "string" ? body.fullName : undefined,
    });
    if (!updated) {
      return jsonOk({ ok: false, error: "Profile not found." }, 404);
    }
    return jsonOk({
      ok: true,
      user: {
        id: updated.id,
        email: updated.email,
        fullName: updated.fullName,
        role: updated.role,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
