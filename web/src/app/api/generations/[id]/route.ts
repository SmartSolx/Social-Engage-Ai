import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { toggleSavedGeneration } from "@/lib/db/store";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const { id } = await context.params;
    const body = (await req.json()) as { isSaved?: boolean };
    const updated = toggleSavedGeneration(ctx.user.id, id, Boolean(body.isSaved));
    if (!updated) {
      return jsonError("Generation not found.", 404);
    }
    return jsonOk({ ok: true, generation: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
