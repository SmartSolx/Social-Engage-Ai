import { requireAdminUser } from "@/lib/auth";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { getAdminOverview } from "@/lib/db/store";

export async function GET(req: Request) {
  try {
    await requireAdminUser(req);
    const overview = getAdminOverview();
    return jsonOk({ ok: true, overview });
  } catch (err) {
    return handleApiError(err);
  }
}
