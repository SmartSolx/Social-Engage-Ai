import { jsonOk } from "@/lib/api-utils";
import { listOAuthProviderStatuses } from "@/lib/oauth";

export async function GET() {
  return jsonOk({
    ok: true,
    providers: listOAuthProviderStatuses(),
  });
}
