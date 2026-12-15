# Security Checklist

- [x] **Passwords:** Hashed with `crypto.scryptSync` + per-user 16-byte random salt and verified with `crypto.timingSafeEqual`.
- [x] **Web Sessions:** HMAC-SHA256 signed tokens stored in `httpOnly`, `sameSite: "lax"` cookies (`secure: true` in production).
- [x] **Extension Auth:** Short-lived, revocable HMAC-signed Bearer tokens bound to `deviceIdentifier` in `extension_devices` (no raw database keys or user passwords in the extension).
- [x] **API Key Encryption:** User BYOK AI keys are encrypted at rest with AES-256-GCM (`encryptSecret`) and never returned in plaintext (only masked hints like `gsk_••••1234`).
- [x] **Server-Side Quotas:** Plan limits (`free`, `pro`, `premium`) are enforced server-side in `/api/ai/generate` and `/api/extension/generate` before calling AI providers.
- [x] **Rate Limiting:** Sliding-window rate limiting on `/api/auth/register`, `/api/auth/login`, `/api/ai/generate`, `/api/settings/test-ai`, and `/api/extension/pair`.
- [x] **Admin RBAC:** `/dashboard/admin` and `/api/admin/*` verify `user.role === "admin"` server-side via `requireAdminUser()`.
- [x] **Row Level Security:** `supabase/migrations/001_initial_schema.sql` enables RLS on all 8 tables with `auth.uid()` policies.
- [ ] **Production Secret Rotation:** Set strong `APP_AUTH_SECRET` and `APP_ENCRYPTION_KEY` in production environment variables before deploying.
