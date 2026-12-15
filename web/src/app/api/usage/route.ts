import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonOk } from "@/lib/api-utils";
import { getUserUsageSummary, listUserUsageRecords } from "@/lib/db/store";

export async function GET(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const summary = getUserUsageSummary(ctx.user.id);
    const records = listUserUsageRecords(ctx.user.id, 50);
    return jsonOk({ ok: true, summary, records });
  } catch (err) {
    return handleApiError(err);
  }
}
