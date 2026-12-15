import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { revokeExtensionDevice } from "@/lib/db/store";

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const { id } = await context.params;
    const revoked = revokeExtensionDevice(ctx.user.id, id);
    if (!revoked) {
      return jsonError("Extension device not found.", 404);
    }
    return jsonOk({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
