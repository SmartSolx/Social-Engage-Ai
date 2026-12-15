import { requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { getWritingPersona, upsertWritingPersona } from "@/lib/db/store";
import { TONES, type ToneId } from "@/lib/tones";

const VALID_TONES = new Set<string>(TONES.map((t) => t.id));

export async function GET(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const persona = getWritingPersona(ctx.user.id);
    return jsonOk({ ok: true, persona });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const body = (await req.json()) as Record<string, unknown>;

    const preferredTone =
      typeof body.preferredTone === "string" && VALID_TONES.has(body.preferredTone)
        ? (body.preferredTone as ToneId)
        : undefined;

    if (typeof body.personaName === "string" && body.personaName.trim().length > 80) {
      return jsonError("Persona name must be 80 characters or fewer.", 400);
    }

    const persona = upsertWritingPersona(ctx.user.id, {
      personaName: typeof body.personaName === "string" ? body.personaName : undefined,
      professionalBackground:
        typeof body.professionalBackground === "string"
          ? body.professionalBackground.slice(0, 600)
          : undefined,
      industry: typeof body.industry === "string" ? body.industry.slice(0, 200) : undefined,
      writingStyle:
        typeof body.writingStyle === "string" ? body.writingStyle.slice(0, 300) : undefined,
      preferredTone,
      audience: typeof body.audience === "string" ? body.audience.slice(0, 300) : undefined,
      brandPositioning:
        typeof body.brandPositioning === "string"
          ? body.brandPositioning.slice(0, 400)
          : undefined,
      customInstructions:
        typeof body.customInstructions === "string"
          ? body.customInstructions.slice(0, 1000)
          : undefined,
    });

    return jsonOk({ ok: true, persona });
  } catch (err) {
    return handleApiError(err);
  }
}
