const DISPOSABLE_DOMAINS = new Set([
  "tempmail.com",
  "temp-mail.org",
  "10minutemail.com",
  "guerrillamail.com",
  "mailinator.com",
  "yopmail.com",
  "throwawaymail.com",
  "getnada.com",
  "sharklasers.com",
  "trashmail.com",
  "dispostable.com",
  "fakeinbox.com",
  "maildrop.cc",
]);

export function validateGmailAddress(rawEmail: unknown): {
  valid: boolean;
  email: string;
  error?: string;
} {
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (!email) {
    return { valid: false, email, error: "Email address is required." };
  }

  const basicFormat = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!basicFormat.test(email)) {
    return { valid: false, email, error: "Please enter a valid email address." };
  }

  const [localPart, domain] = email.split("@");
  if (!localPart || !domain) {
    return { valid: false, email, error: "Please enter a valid email address." };
  }

  if (DISPOSABLE_DOMAINS.has(domain) || domain !== "gmail.com") {
    return {
      valid: false,
      email,
      error:
        "Only valid @gmail.com addresses are allowed. Temporary, disposable, and non-Gmail domains are not supported.",
    };
  }

  // Gmail local-part rules: 6-30 chars (before + alias), letters, digits, dots
  const baseLocal = localPart.split("+")[0];
  if (!/^[a-z0-9.]{3,64}$/.test(baseLocal) || baseLocal.startsWith(".") || baseLocal.endsWith(".") || baseLocal.includes("..")) {
    return {
      valid: false,
      email,
      error: "Please enter a valid @gmail.com username.",
    };
  }

  return { valid: true, email };
}
