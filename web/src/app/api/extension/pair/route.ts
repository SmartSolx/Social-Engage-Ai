import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { consumePairingSession, createPairingSession } from "@/lib/db/store";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`ext-pair:${ip}`, 20, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { ok: false, error: "Too many pairing requests." },
      { status: 429, headers: CORS_HEADERS }
    );
  }

  let body: Record<string, unknown> = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const deviceName =
    typeof body.deviceName === "string" && body.deviceName.trim()
      ? body.deviceName.trim().slice(0, 80)
      : "Chrome Extension";
  const deviceIdentifier =
    typeof body.deviceIdentifier === "string" && body.deviceIdentifier.trim()
      ? body.deviceIdentifier.trim().slice(0, 80)
      : crypto.randomUUID();

  const code = crypto.randomBytes(4).toString("hex").toUpperCase();
  const session = createPairingSession({ code, deviceName, deviceIdentifier });

  return NextResponse.json(
    {
      ok: true,
      code: session.code,
      deviceIdentifier: session.deviceIdentifier,
      expiresAt: session.expiresAt,
    },
    { status: 201, headers: CORS_HEADERS }
  );
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const code = (searchParams.get("code") || "").trim().toUpperCase();
  if (!code) {
    return NextResponse.json(
      { ok: false, error: "Pairing code is required." },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const session = consumePairingSession(code);
  if (!session) {
    return NextResponse.json(
      { ok: false, error: "Pairing session expired or not found." },
      { status: 404, headers: CORS_HEADERS }
    );
  }

  if (session.status === "pending") {
    return NextResponse.json(
      { ok: true, status: "pending" },
      { status: 200, headers: CORS_HEADERS }
    );
  }

  if (session.status === "approved" && session.accessToken) {
    return NextResponse.json(
      {
        ok: true,
        status: "approved",
        accessToken: session.accessToken,
      },
      { status: 200, headers: CORS_HEADERS }
    );
  }

  return NextResponse.json(
    { ok: false, error: "Pairing code already used." },
    { status: 410, headers: CORS_HEADERS }
  );
}
