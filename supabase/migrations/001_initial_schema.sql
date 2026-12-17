-- Social Engage AI — Initial Relational Database Schema (PostgreSQL / Supabase)
-- Includes all core SaaS tables, indexes, constraints, and Row Level Security (RLS) policies.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles (extends auth.users in Supabase)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Writing Personas
CREATE TABLE IF NOT EXISTS public.writing_personas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  persona_name TEXT NOT NULL DEFAULT 'Default Professional Voice',
  professional_background TEXT NOT NULL DEFAULT '',
  industry TEXT NOT NULL DEFAULT '',
  writing_style TEXT NOT NULL DEFAULT 'Practical, conversational, peer-to-peer',
  preferred_tone TEXT NOT NULL DEFAULT 'insightful' CHECK (preferred_tone IN ('insightful', 'question', 'supportive', 'contrarian', 'story', 'punchy')),
  audience TEXT NOT NULL DEFAULT '',
  brand_positioning TEXT NOT NULL DEFAULT '',
  custom_instructions TEXT NOT NULL DEFAULT '',
  is_default BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_writing_personas_user_id ON public.writing_personas(user_id);

-- 3. User Settings (AI provider preferences & platform toggles; API keys stored encrypted)
CREATE TABLE IF NOT EXISTS public.user_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  preferred_provider TEXT NOT NULL DEFAULT 'groq' CHECK (preferred_provider IN ('groq', 'gemini', 'openrouter', 'cloudflare', 'custom')),
  preferred_model TEXT NOT NULL DEFAULT '',
  encrypted_api_key TEXT NOT NULL DEFAULT '',
  api_key_hint TEXT NOT NULL DEFAULT '',
  cloudflare_account_id TEXT NOT NULL DEFAULT '',
  cloudflare_email TEXT NOT NULL DEFAULT '',
  custom_endpoint TEXT NOT NULL DEFAULT '',
  enabled_linkedin BOOLEAN NOT NULL DEFAULT TRUE,
  enabled_facebook BOOLEAN NOT NULL DEFAULT TRUE,
  enabled_x BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Subscription Plans (configurable limits, zero-budget modular billing)
CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id TEXT PRIMARY KEY CHECK (id IN ('free', 'pro', 'premium')),
  name TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL DEFAULT 0,
  billing_period TEXT NOT NULL DEFAULT 'monthly' CHECK (billing_period IN ('monthly', 'yearly')),
  generation_limit INTEGER NOT NULL,
  features JSONB NOT NULL DEFAULT '[]'::JSONB,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed default configurable plans (prices are placeholder/configurable, not hardcoded final commitments)
INSERT INTO public.subscription_plans (id, name, price, billing_period, generation_limit, features, is_active)
VALUES
  ('free', 'Free', 0.00, 'monthly', 30, '["30 AI generations / month", "Basic writing tones", "1 Writing Persona", "LinkedIn, Facebook & X support", "Chrome Extension access"]'::JSONB, TRUE),
  ('pro', 'Pro', 5.00, 'monthly', 500, '["500 AI generations / month", "All 6 writing tones", "Advanced Writing Persona", "Full generation history", "Custom AI provider BYOK"]'::JSONB, TRUE),
  ('premium', 'Premium', 12.00, 'monthly', 2500, '["2,500 AI generations / month", "All 6 writing tones", "Expanded personalization", "Priority provider fallback", "Early access to Phase 2 AI tools"]'::JSONB, TRUE)
ON CONFLICT (id) DO NOTHING;

-- 5. User Subscriptions
CREATE TABLE IF NOT EXISTS public.user_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES public.subscription_plans(id) DEFAULT 'free',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'canceled', 'past_due', 'trialing')),
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_subscriptions_user_id ON public.user_subscriptions(user_id);

-- 6. AI Generations (history + saved outputs)
CREATE TABLE IF NOT EXISTS public.ai_generations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('linkedin', 'facebook', 'x')),
  tone TEXT NOT NULL CHECK (tone IN ('insightful', 'question', 'supportive', 'contrarian', 'story', 'punchy')),
  post_author TEXT DEFAULT '',
  input_content TEXT NOT NULL,
  reply_to_content TEXT DEFAULT '',
  generated_content TEXT NOT NULL,
  provider TEXT NOT NULL,
  model TEXT NOT NULL DEFAULT '',
  mode TEXT NOT NULL DEFAULT 'live' CHECK (mode IN ('live', 'demo')),
  source TEXT NOT NULL DEFAULT 'web' CHECK (source IN ('web', 'extension')),
  is_saved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_generations_user_created ON public.ai_generations(user_id, created_at DESC);

-- 7. Usage Records (centralized monthly accounting shared by web & extension)
CREATE TABLE IF NOT EXISTS public.usage_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  action_type TEXT NOT NULL DEFAULT 'comment_generation',
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  platform TEXT DEFAULT '',
  tone TEXT DEFAULT '',
  provider TEXT DEFAULT '',
  source TEXT NOT NULL DEFAULT 'web' CHECK (source IN ('web', 'extension')),
  subscription_period TEXT NOT NULL, -- YYYY-MM format
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_usage_records_user_period ON public.usage_records(user_id, subscription_period);

-- 8. Extension Devices (linked Chrome Extension installations)
CREATE TABLE IF NOT EXISTS public.extension_devices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  device_name TEXT NOT NULL DEFAULT 'Chrome Browser',
  device_identifier TEXT NOT NULL,
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, device_identifier)
);

CREATE INDEX IF NOT EXISTS idx_extension_devices_user_id ON public.extension_devices(user_id);

-- ==========================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.writing_personas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_generations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extension_devices ENABLE ROW LEVEL SECURITY;

-- Profiles: users can view & update their own profile
CREATE POLICY "profiles_select_own" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id);

-- Writing Personas: users manage only their own personas
CREATE POLICY "personas_all_own" ON public.writing_personas FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- User Settings: users manage only their own settings
CREATE POLICY "settings_all_own" ON public.user_settings FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Subscription Plans: readable by anyone (public pricing), writable only by service_role
CREATE POLICY "plans_select_public" ON public.subscription_plans FOR SELECT USING (is_active = TRUE);

-- User Subscriptions: users can view their own subscription
CREATE POLICY "subscriptions_select_own" ON public.user_subscriptions FOR SELECT USING (auth.uid() = user_id);

-- AI Generations: users can view, insert, update (is_saved), delete their own generations
CREATE POLICY "generations_all_own" ON public.ai_generations FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Usage Records: users can view their own usage records (inserts handled server-side)
CREATE POLICY "usage_select_own" ON public.usage_records FOR SELECT USING (auth.uid() = user_id);

-- Extension Devices: users can view & revoke their own devices
CREATE POLICY "devices_all_own" ON public.extension_devices FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 9. OAuth Identities (Unified Social-Login-Only Authentication: Google, LinkedIn, Facebook, X)
CREATE TABLE IF NOT EXISTS public.oauth_identities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  provider TEXT NOT NULL CHECK (provider IN ('google', 'linkedin', 'facebook', 'x')),
  provider_user_id TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  display_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL DEFAULT '',
  username TEXT DEFAULT '',
  last_login_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (provider, provider_user_id)
);

CREATE INDEX IF NOT EXISTS idx_oauth_identities_user_id ON public.oauth_identities(user_id);

ALTER TABLE public.oauth_identities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "oauth_identities_select_own" ON public.oauth_identities FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "oauth_identities_delete_own" ON public.oauth_identities FOR DELETE USING (auth.uid() = user_id);

-- 10. Payment Transactions (Checkout & Webhook Verification)
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tran_id TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_id TEXT NOT NULL REFERENCES public.subscription_plans(id),
  amount NUMERIC(10, 2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'USD',
  payment_method TEXT NOT NULL CHECK (payment_method IN ('visa', 'mastercard', 'bkash', 'nagad', 'rocket')),
  gateway TEXT NOT NULL CHECK (gateway IN ('sslcommerz', 'stripe', 'sandbox')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'failed', 'canceled')),
  gateway_val_id TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_transactions_user ON public.payment_transactions(user_id, created_at DESC);

ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "payment_tx_select_own" ON public.payment_transactions FOR SELECT USING (auth.uid() = user_id);

-- 11. Saved Target Profiles (Max 50 per user enforced in API/service layer)
CREATE TABLE IF NOT EXISTS public.saved_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  platform TEXT NOT NULL CHECK (platform IN ('linkedin', 'facebook', 'x', 'instagram')),
  profile_url TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saved_profiles_user ON public.saved_profiles(user_id, created_at DESC);

ALTER TABLE public.saved_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "saved_profiles_all_own" ON public.saved_profiles FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
