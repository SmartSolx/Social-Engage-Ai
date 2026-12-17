import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import {
  createSavedProfile,
  listSavedProfiles,
  MAX_SAVED_PROFILES,
} from "@/lib/db/store";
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

export async function GET(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const profiles = listSavedProfiles(ctx.user.id);
    return jsonOk({
      ok: true,
      profiles,
      count: profiles.length,
      maxLimit: MAX_SAVED_PROFILES,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return jsonError("Invalid JSON body.", 400);
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const platform = (typeof body.platform === "string" ? body.platform : "linkedin") as TargetProfilePlatform;
    const rawUrl = typeof body.profileUrl === "string" ? body.profileUrl.trim() : "";
    const notes = typeof body.notes === "string" ? body.notes.trim().slice(0, 200) : "";

    if (!name || name.length > 80) {
      return jsonError("Profile name/label is required (max 80 characters).", 400);
    }
    if (!VALID_PLATFORMS.has(platform)) {
      return jsonError("Unsupported platform. Choose linkedin, facebook, x, or instagram.", 400);
    }
    const validUrl = normalizeHttpUrl(rawUrl);
    if (!validUrl) {
      return jsonError("Please enter a valid profile URL starting with https:// or http://.", 400);
    }

    const result = createSavedProfile({
      userId: ctx.user.id,
      name,
      platform,
      profileUrl: validUrl,
      notes,
    });

    if (!result.ok) {
      return jsonError(result.error, result.status, { code: "PROFILE_LIMIT_REACHED" });
    }

    return jsonOk({ ok: true, profile: result.profile }, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
