import { createExtensionAccessToken, requireAuthenticatedUser } from "@/lib/auth";
import { handleApiError, jsonError, jsonOk } from "@/lib/api-utils";
import { approvePairingSession, registerExtensionDevice } from "@/lib/db/store";

export async function POST(req: Request) {
  try {
    const ctx = await requireAuthenticatedUser(req);
    const body = (await req.json()) as {
      code?: string;
      deviceName?: string;
      deviceIdentifier?: string;
    };

    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
    const deviceName =
      typeof body.deviceName === "string" && body.deviceName.trim()
        ? body.deviceName.trim().slice(0, 80)
        : "Chrome Extension";
    const deviceIdentifier =
      typeof body.deviceIdentifier === "string" && body.deviceIdentifier.trim()
        ? body.deviceIdentifier.trim().slice(0, 80)
        : `manual-${Date.now()}`;

    const device = registerExtensionDevice({
      userId: ctx.user.id,
      deviceIdentifier,
      deviceName,
    });

    const accessToken = createExtensionAccessToken(ctx.user, device.deviceIdentifier);

    if (code) {
      const approved = approvePairingSession({
        code,
        userId: ctx.user.id,
        accessToken,
      });
      if (!approved) {
        return jsonError("Pairing code expired or invalid. Please start pairing again from the extension.", 404);
      }
      return jsonOk({ ok: true, mode: "paired", device });
    }

    // Manual token generation fallback if user opened /extension-connect directly
    return jsonOk({ ok: true, mode: "manual", accessToken, device });
  } catch (err) {
    return handleApiError(err);
  }
}
