# API Documentation

All endpoints are served under `/api/*` in `web/src/app/api/`.

## Health & Auth (Social Login Only — OAuth 2.0 / OIDC)
- `GET /api/health` — Returns service status and active storage mode.
- `GET /api/auth/oauth/providers` — Lists the 4 social providers (`google`, `linkedin`, `facebook`, `x`) and their configuration status.
- `GET /api/auth/oauth/[provider]` — Initiates OAuth 2.0 / OIDC login (or provider linking with `?link=1`) with signed CSRF `state` and PKCE `code_challenge`.
- `GET /api/auth/oauth/[provider]/callback` — Validates `state`, exchanges `code` + `code_verifier`, resolves or creates the unified `Profile`, and sets the HTTP-only `se_session` cookie.
- `GET /api/auth/providers` — Lists connected social providers for the authenticated user.
- `DELETE /api/auth/providers/[provider]` — Unlinks a secondary social provider (blocks unlinking the last remaining provider).
- `POST /api/auth/logout` — Clears `se_session` cookie.
- `GET /api/auth/me` — Returns authenticated profile, subscription, usage summary, and extension devices.
- `PATCH /api/auth/me` — Updates `fullName`.

## Persona, Settings & AI
- `GET /api/persona` / `PUT /api/persona` — Read or update Writing Persona.
- `GET /api/settings` / `PUT /api/settings` — Read or update AI provider, model, platform toggles, and encrypted BYOK API key (`clearApiKey: true` removes stored key).
- `POST /api/settings/test-ai` — Tests configured AI provider against a sample LinkedIn post.
- `POST /api/ai/generate` — Body: `{ platform, tone, postText, postAuthor?, replyToText?, replyToAuthor? }`. Enforces monthly plan quota and records `ai_generations` + `usage_records`.
- `GET /api/generations` — Lists recent generations for the authenticated user.
- `PATCH /api/generations/[id]` — Body: `{ isSaved }`. Toggles saved state.
- `GET /api/usage` — Returns current period `summary` and `records`.
- `GET /api/subscription` / `POST /api/subscription` — Lists plans or switches plan (`{ planId }`).

## Chrome Extension Endpoints (`Authorization: Bearer <extensionToken>`)
- `POST /api/extension/pair` — Initiates 5-minute pairing code.
- `GET /api/extension/pair?code=...` — Polls pairing approval and consumes token once.
- `POST /api/extension/pair/approve` — Authenticated web user approves pairing code or mints a manual token.
- `GET /api/extension/sync` — Syncs user profile, persona, platform toggles, and usage quota.
- `POST /api/extension/generate` — Generates comment via server-side AI pipeline (`source: "extension"`).
- `DELETE /api/extension/devices/[id]` — Revokes a connected extension device.

## Admin Endpoints (Server-Side `role === "admin"` Required)
- `GET /api/admin/overview` — Users, plans, platform/provider counts, and monthly totals.
- `PATCH /api/admin/users/[id]` — Updates user `planId` or `role`.
- `PATCH /api/admin/plans/[id]` — Updates plan `generationLimit`, `price`, or `isActive`.
