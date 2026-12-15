import { jsonOk } from "@/lib/api-utils";
import { isSupabaseConfigured } from "@/lib/db/store";

export async function GET() {
  return jsonOk({
    ok: true,
    service: "social-engage-ai",
    storageMode: isSupabaseConfigured() ? "supabase" : "local-json",
    timestamp: new Date().toISOString(),
  });
}
