import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { listUserGenerations } from "@/lib/db/store";

export async function GET(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const generations = listUserGenerations(ctx.user.id, 40);
    return jsonOk({ ok: true, generations });
  } catch (err) {
    return handleApiError(err);
  }
}
