import { jsonError, jsonOk } from "@/lib/api-utils";
import { createPasswordResetCode } from "@/lib/db/store";
import { sendOtpEmail } from "@/lib/email";
import { validateGmailAddress } from "@/lib/email-validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`forgot:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return jsonError("Too many password reset requests. Please try again later.", 429);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  const emailCheck = validateGmailAddress(body.email);
  if (!emailCheck.valid) {
    return jsonError(emailCheck.error || "Please enter a valid @gmail.com address.", 400);
  }

  const created = createPasswordResetCode(emailCheck.email);
  if (!created) {
    return jsonOk({
      ok: true,
      message: "If an account exists for that Gmail address, a 6-digit reset code has been sent.",
    });
  }

  const emailRes = await sendOtpEmail(emailCheck.email, created.code, "reset");

  return jsonOk({
    ok: true,
    emailSent: emailRes.sent,
    message: emailRes.sent
      ? "A 6-digit password reset code has been sent to your Gmail address."
      : "No email provider (SMTP/Resend) is configured on this server. Use the verification code below in dev mode.",
    ...(!emailRes.sent && process.env.NODE_ENV !== "production"
      ? { devResetCode: created.code }
      : {}),
  });
}
