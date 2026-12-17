import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import {
  getPaymentTransactionByTranId,
  getUserSubscription,
  getUserUsageSummary,
  listUserTransactions,
} from "@/lib/db/store";

export async function GET(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const { searchParams } = new URL(req.url);
    const tranId = (searchParams.get("tranId") || "").trim();

    if (tranId) {
      const tx = getPaymentTransactionByTranId(tranId);
      if (!tx || tx.userId !== ctx.user.id) {
        return jsonError("Transaction not found.", 404);
      }
      return jsonOk({
        ok: true,
        transaction: tx,
        subscription: getUserSubscription(ctx.user.id),
        usage: getUserUsageSummary(ctx.user.id),
      });
    }

    const transactions = listUserTransactions(ctx.user.id, 15);
    return jsonOk({
      ok: true,
      transactions,
      subscription: getUserSubscription(ctx.user.id),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
