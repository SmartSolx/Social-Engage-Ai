import { jsonError, jsonOk } from "@/lib/api-utils";
import { createPasswordResetCode } from "@/lib/db/store";
import { validateGmailAddress } from "@/lib/email-validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

async function trySendResetEmail(email: string, code: string): Promise<boolean> {
  const resendKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.EMAIL_FROM || "noreply@socialengage.ai";
  if (!resendKey) return false;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${resendKey}`,
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject: "Social Engage AI — Password Reset Code",
        text: `Your Social Engage AI password reset code is: ${code}\n\nThis code expires in 15 minutes.`,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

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
    // Do not reveal whether an email is registered
    return jsonOk({
      ok: true,
      message: "If an account exists for that Gmail address, a 6-digit reset code has been issued.",
    });
  }

  const emailSent = await trySendResetEmail(emailCheck.email, created.code);

  return jsonOk({
    ok: true,
    emailSent,
    message: emailSent
      ? "A 6-digit password reset code has been sent to your Gmail address."
      : "No email provider (RESEND_API_KEY) is configured on this server. Use the verification code below to complete your reset.",
    ...(!emailSent ? { devResetCode: created.code } : {}),
  });
}
