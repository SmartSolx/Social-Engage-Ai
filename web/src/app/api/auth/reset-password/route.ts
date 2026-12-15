import { jsonError, jsonOk } from "@/lib/api-utils";
import { resetPasswordWithCode } from "@/lib/db/store";
import { validateGmailAddress } from "@/lib/email-validation";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`reset:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return jsonError("Too many reset attempts. Please try again later.", 429);
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return jsonError("Invalid JSON body.", 400);
  }

  const emailCheck = validateGmailAddress(body.email);
  const code = typeof body.code === "string" ? body.code.trim() : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

  if (!emailCheck.valid) {
    return jsonError(emailCheck.error || "Valid @gmail.com email is required.", 400);
  }
  if (!/^\d{6}$/.test(code)) {
    return jsonError("Please enter the 6-digit verification code.", 400);
  }
  if (newPassword.length < 8) {
    return jsonError("New password must be at least 8 characters long.", 400);
  }

  const success = resetPasswordWithCode(emailCheck.email, code, newPassword);
  if (!success) {
    return jsonError("Invalid or expired reset code.", 400);
  }

  return jsonOk({
    ok: true,
    message: "Password has been reset successfully. You can now log in.",
  });
}
