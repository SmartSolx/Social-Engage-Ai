import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth";
import {
  getUserSettings,
  getUserUsageSummary,
  getWritingPersona,
  registerExtensionDevice,
} from "@/lib/db/store";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    if (ctx.deviceId) {
      registerExtensionDevice({
        userId: ctx.user.id,
        deviceIdentifier: ctx.deviceId,
        deviceName: "Chrome Extension",
      });
    }

    const persona = getWritingPersona(ctx.user.id);
    const settings = getUserSettings(ctx.user.id);
    const usage = getUserUsageSummary(ctx.user.id);

    return NextResponse.json(
      {
        ok: true,
        user: {
          id: ctx.user.id,
          email: ctx.user.email,
          fullName: ctx.user.fullName,
        },
        persona: {
          personaName: persona.personaName,
          professionalBackground: persona.professionalBackground,
          industry: persona.industry,
          writingStyle: persona.writingStyle,
          preferredTone: persona.preferredTone,
          audience: persona.audience,
          brandPositioning: persona.brandPositioning,
          customInstructions: persona.customInstructions,
        },
        settings: {
          enabledLinkedIn: settings.enabledLinkedIn,
          enabledFacebook: settings.enabledFacebook,
          enabledX: settings.enabledX,
          preferredProvider: settings.preferredProvider,
          preferredModel: settings.preferredModel,
          hasApiKey: Boolean(settings.encryptedApiKey),
        },
        usage,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  } catch (err) {
    const status =
      typeof (err as { status?: number })?.status === "number"
        ? (err as { status: number }).status
        : 401;
    const message = err instanceof Error ? err.message : "Unauthorized";
    return NextResponse.json(
      { ok: false, error: message },
      { status, headers: CORS_HEADERS }
    );
  }
}
