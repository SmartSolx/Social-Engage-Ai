import nodemailer from "nodemailer";

export type OtpPurpose = "login" | "signup" | "reset";

export interface SendEmailResult {
  sent: boolean;
  provider: "smtp" | "resend" | "none";
  error?: string;
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST &&
      process.env.SMTP_USER &&
      process.env.SMTP_PASS
  );
}

export function isEmailServiceConfigured(): boolean {
  return isSmtpConfigured() || Boolean(process.env.RESEND_API_KEY);
}

async function sendViaSmtp(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<SendEmailResult> {
  const host = process.env.SMTP_HOST!;
  const port = parseInt(process.env.SMTP_PORT || "465", 10);
  const user = process.env.SMTP_USER!;
  const pass = process.env.SMTP_PASS!;
  const from = process.env.SMTP_FROM || user;

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from,
      to: params.to,
      subject: params.subject,
      text: params.text,
      html: params.html,
    });

    return { sent: true, provider: "smtp" };
  } catch (err) {
    const message = err instanceof Error ? err.message : "SMTP delivery failed.";
    console.error("[email] SMTP error:", message);
    return { sent: false, provider: "smtp", error: message };
  }
}

async function sendViaResend(params: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<SendEmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false, provider: "none" };
  const from = process.env.SMTP_FROM || process.env.EMAIL_FROM || "noreply@smartsolx.com";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        text: params.text,
        html: params.html,
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return { sent: false, provider: "resend", error: errText || `HTTP ${res.status}` };
    }
    return { sent: true, provider: "resend" };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Resend delivery failed.";
    return { sent: false, provider: "resend", error: message };
  }
}

export async function sendOtpEmail(
  to: string,
  code: string,
  purpose: OtpPurpose
): Promise<SendEmailResult> {
  const actionTitle =
    purpose === "signup"
      ? "Verify your Social Engage AI account"
      : purpose === "reset"
        ? "Reset your Social Engage AI password"
        : "Your Social Engage AI login code";

  const actionNote =
    purpose === "signup"
      ? "Enter this 6-digit code to finish creating your account."
      : purpose === "reset"
        ? "Enter this 6-digit code to reset your password."
        : "Enter this 6-digit code to complete your sign-in.";

  const text = `${actionTitle}\n\nYour verification code is: ${code}\n\n${actionNote} This code expires in 10 minutes. If you did not request this, you can safely ignore this email.`;

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:480px;margin:0 auto;padding:28px;background:#070b1a;color:#f8fafc;border-radius:16px;border:1px solid #1e293b;">
      <div style="font-size:18px;font-weight:700;margin-bottom:8px;color:#ffffff;">Social Engage <span style="color:#22d3ee;">AI</span></div>
      <h1 style="font-size:20px;margin:0 0 12px 0;color:#ffffff;">${actionTitle}</h1>
      <p style="font-size:14px;line-height:1.5;color:#cbd5e1;margin:0 0 20px 0;">${actionNote}</p>
      <div style="background:#050814;border:1px solid rgba(34,211,238,0.35);border-radius:12px;padding:18px;text-align:center;margin-bottom:20px;">
        <span style="font-family:monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#22d3ee;">${code}</span>
      </div>
      <p style="font-size:12px;color:#94a3b8;margin:0;">This code expires in 10 minutes. If you did not request this, please ignore this message.</p>
    </div>
  `;

  if (isSmtpConfigured()) {
    return sendViaSmtp({ to, subject: actionTitle, text, html });
  }
  if (process.env.RESEND_API_KEY) {
    return sendViaResend({ to, subject: actionTitle, text, html });
  }

  return { sent: false, provider: "none", error: "No email provider configured." };
}
