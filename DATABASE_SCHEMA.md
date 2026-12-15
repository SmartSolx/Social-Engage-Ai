# Database Schema

The relational schema is defined in [001_initial_schema.sql](./supabase/migrations/001_initial_schema.sql) and mirrored in `web/src/lib/db/types.ts`.

## Tables
1. **`profiles`**: `id`, `email`, `full_name`, `avatar_url`, `role` (`user` | `admin`), `created_at`, `updated_at`.
2. **`writing_personas`**: `id`, `user_id`, `persona_name`, `professional_background`, `industry`, `writing_style`, `preferred_tone`, `audience`, `brand_positioning`, `custom_instructions`, `is_default`, `created_at`, `updated_at`.
3. **`user_settings`**: `id`, `user_id`, `preferred_provider`, `preferred_model`, `encrypted_api_key`, `api_key_hint`, `cloudflare_account_id`, `cloudflare_email`, `custom_endpoint`, `enabled_linkedin`, `enabled_facebook`, `enabled_x`, `created_at`, `updated_at`.
4. **`subscription_plans`**: `id` (`free` | `pro` | `premium`), `name`, `price`, `billing_period`, `generation_limit`, `features` (JSONB), `is_active`.
5. **`user_subscriptions`**: `id`, `user_id`, `plan_id`, `status`, `started_at`, `expires_at`, `created_at`, `updated_at`.
6. **`ai_generations`**: `id`, `user_id`, `platform`, `tone`, `post_author`, `input_content`, `reply_to_content`, `generated_content`, `provider`, `model`, `mode` (`live` | `demo`), `source` (`web` | `extension`), `is_saved`, `created_at`.
7. **`usage_records`**: `id`, `user_id`, `action_type`, `quantity`, `platform`, `tone`, `provider`, `source`, `subscription_period` (`YYYY-MM`), `created_at`.
8. **`extension_devices`**: `id`, `user_id`, `device_name`, `device_identifier`, `last_seen_at`, `revoked_at`, `created_at`.

## Security & Isolation
- All user-owned tables have **Row Level Security (RLS)** enabled in PostgreSQL (`auth.uid() = user_id`).
- User API keys are encrypted with **AES-256-GCM** before persistence and never returned in plaintext.
