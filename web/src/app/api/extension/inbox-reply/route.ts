import { NextResponse } from "next/server";
import { handleInboxReplyRequest } from "@/app/api/ai/inbox-reply/route";
import { AuthError } from "@/lib/auth";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
};

export function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function POST(req: Request) {
  try {
    const response = await handleInboxReplyRequest(req, "extension");
    const data = await response.json();
    return NextResponse.json(data, {
      status: response.status,
      headers: CORS_HEADERS,
    });
  } catch (err) {
    const status = err instanceof AuthError ? err.status : 500;
    const message = err instanceof Error ? err.message : "Inbox reply generation failed.";
    return NextResponse.json(
      { ok: false, error: message },
      { status, headers: CORS_HEADERS }
    );
  }
}
