import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { deleteSavedProfile, updateSavedProfile } from "@/lib/db/store";
import type { TargetProfilePlatform } from "@/lib/db/types";

const VALID_PLATFORMS = new Set<TargetProfilePlatform>(["linkedin", "facebook", "x", "instagram"]);

function normalizeHttpUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const { id } = await context.params;
    const body = (await req.json()) as Record<string, unknown>;

    const updates: Parameters<typeof updateSavedProfile>[2] = {};
    if (typeof body.name === "string") {
      const name = body.name.trim();
      if (!name || name.length > 80) {
        return jsonError("Profile name/label must be 1–80 characters.", 400);
      }
      updates.name = name;
    }
    if (typeof body.platform === "string") {
      if (!VALID_PLATFORMS.has(body.platform as TargetProfilePlatform)) {
        return jsonError("Unsupported platform.", 400);
      }
      updates.platform = body.platform as TargetProfilePlatform;
    }
    if (typeof body.profileUrl === "string") {
      const validUrl = normalizeHttpUrl(body.profileUrl);
      if (!validUrl) {
        return jsonError("Please enter a valid profile URL starting with https:// or http://.", 400);
      }
      updates.profileUrl = validUrl;
    }
    if (typeof body.notes === "string") {
      updates.notes = body.notes.trim().slice(0, 200);
    }

    const updated = updateSavedProfile(ctx.user.id, id, updates);
    if (!updated) {
      return jsonError("Saved profile not found.", 404);
    }
    return jsonOk({ ok: true, profile: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const { id } = await context.params;
    const deleted = deleteSavedProfile(ctx.user.id, id);
    if (!deleted) {
      return jsonError("Saved profile not found.", 404);
    }
    return jsonOk({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
