# Environment Setup

## Zero-Budget Local Setup (No External Accounts Required)
1. Navigate to `web/` and install dependencies:
   ```bash
   cd web
   npm install
   ```
2. Copy `.env.example` to `.env.local` (optional for local dev; defaults work automatically):
   ```bash
   cp .env.example .env.local
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```

## Optional Production Secrets
- `APP_AUTH_SECRET`: 32+ character random secret for signing session and extension tokens.
- `APP_ENCRYPTION_KEY`: 32+ character random secret for AES-256-GCM encryption of user BYOK API keys.
- `ADMIN_EMAIL`: Email address automatically granted `admin` role upon registration (the first registered user is also granted `admin` role).

## Optional Free-Tier AI Provider Keys
If you want platform-managed AI generation without requiring users to enter their own keys, configure any of:
- `GROQ_API_KEY` (Free tier at console.groq.com)
- `GEMINI_API_KEY` (Free tier at aistudio.google.com)
- `OPENROUTER_API_KEY` (Free `:free` models at openrouter.ai)
- `CLOUDFLARE_API_KEY` + `CLOUDFLARE_ACCOUNT_ID` (10k Neurons/day free on Cloudflare Workers AI)

## Optional Supabase PostgreSQL
Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY`, then run `supabase/migrations/001_initial_schema.sql` in your Supabase SQL Editor.

## Social Authentication (OAuth 2.0 / OIDC) Setup
Social Engage AI uses social login exclusively via **Google**, **LinkedIn**, **Facebook**, and **X**.
Configure the redirect/callback URLs in each developer portal using your `NEXT_PUBLIC_APP_URL` (e.g. `https://engage.smartsolx.com` or `http://localhost:3000`):
- **Google:** `{APP_URL}/api/auth/oauth/google/callback` (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`)
- **LinkedIn:** `{APP_URL}/api/auth/oauth/linkedin/callback` (`LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`) — enable *Sign In with LinkedIn using OpenID Connect*
- **Facebook:** `{APP_URL}/api/auth/oauth/facebook/callback` (`FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`)
- **X (Twitter):** `{APP_URL}/api/auth/oauth/x/callback` (`X_CLIENT_ID`, `X_CLIENT_SECRET`) — OAuth 2.0 with PKCE
