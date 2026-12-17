import type { SocialPlatform, ToneId } from "@/lib/tones";

export type UserRole = "user" | "admin";
export type PlanId = "free" | "pro" | "premium";
export type SubscriptionStatus = "active" | "canceled" | "past_due" | "trialing";
export type AIProviderId = "groq" | "gemini" | "openrouter" | "cloudflare" | "custom";
export type OAuthProviderId = "google" | "linkedin" | "facebook" | "x";

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string;
  role: UserRole;
  createdAt: string;
  updatedAt: string;
}

export interface OAuthIdentity {
  id: string;
  userId: string;
  provider: OAuthProviderId;
  providerUserId: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  avatarUrl: string;
  username?: string;
  lastLoginAt: string;
  createdAt: string;
}

export interface WritingPersona {
  id: string;
  userId: string;
  personaName: string;
  professionalBackground: string;
  industry: string;
  writingStyle: string;
  preferredTone: ToneId;
  audience: string;
  brandPositioning: string;
  customInstructions: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserSettings {
  id: string;
  userId: string;
  preferredProvider: AIProviderId;
  preferredModel: string;
  encryptedApiKey: string;
  apiKeyHint: string;
  cloudflareAccountId: string;
  cloudflareEmail: string;
  customEndpoint: string;
  enabledLinkedIn: boolean;
  enabledFacebook: boolean;
  enabledX: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  price: number;
  billingPeriod: "monthly" | "yearly";
  generationLimit: number;
  features: string[];
  allowedTones: ToneId[];
  isActive: boolean;
}

export interface UserSubscription {
  id: string;
  userId: string;
  planId: PlanId;
  status: SubscriptionStatus;
  startedAt: string;
  expiresAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AIGeneration {
  id: string;
  userId: string;
  platform: SocialPlatform;
  tone: ToneId;
  postAuthor: string;
  inputContent: string;
  replyToContent: string;
  generatedContent: string;
  provider: string;
  model: string;
  mode: "live" | "demo";
  source: "web" | "extension";
  isSaved: boolean;
  createdAt: string;
}

export interface UsageRecord {
  id: string;
  userId: string;
  actionType: "comment_generation";
  quantity: number;
  platform: SocialPlatform;
  tone: ToneId;
  provider: string;
  source: "web" | "extension";
  subscriptionPeriod: string; // YYYY-MM
  createdAt: string;
}

export interface ExtensionDevice {
  id: string;
  userId: string;
  deviceName: string;
  deviceIdentifier: string;
  lastSeenAt: string;
  revokedAt: string | null;
  createdAt: string;
}

export interface ExtensionPairingSession {
  code: string;
  deviceName: string;
  deviceIdentifier: string;
  status: "pending" | "approved" | "consumed";
  userId?: string;
  accessToken?: string;
  createdAt: string;
  expiresAt: string;
}

export interface UsageSummary {
  period: string;
  used: number;
  limit: number;
  remaining: number;
  planId: PlanId;
  planName: string;
  allowedTones: ToneId[];
  isLimitReached: boolean;
}

export type PaymentMethodId = "visa" | "mastercard" | "bkash" | "nagad" | "rocket";
export type PaymentGatewayId = "sslcommerz" | "stripe" | "sandbox";
export type PaymentStatus = "pending" | "paid" | "failed" | "canceled";

export interface PaymentTransaction {
  id: string;
  tranId: string;
  userId: string;
  planId: PlanId;
  amount: number;
  currency: "USD";
  paymentMethod: PaymentMethodId;
  gateway: PaymentGatewayId;
  status: PaymentStatus;
  gatewayValId?: string;
  createdAt: string;
  updatedAt: string;
}

export type TargetProfilePlatform = SocialPlatform | "instagram";

export interface SavedTargetProfile {
  id: string;
  userId: string;
  name: string;
  platform: TargetProfilePlatform;
  profileUrl: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}
