import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type {
  AIGeneration,
  ExtensionDevice,
  ExtensionPairingSession,
  OAuthIdentity,
  OAuthProviderId,
  PaymentGatewayId,
  PaymentMethodId,
  PaymentTransaction,
  PlanId,
  Profile,
  SavedTargetProfile,
  SubscriptionPlan,
  TargetProfilePlatform,
  UsageRecord,
  UsageSummary,
  UserSettings,
  UserSubscription,
  WritingPersona,
} from "@/lib/db/types";
import type { SocialPlatform, ToneId } from "@/lib/tones";

export const MAX_SAVED_PROFILES = 50;

interface DatabaseSchema {
  profiles: Profile[];
  oauthIdentities: OAuthIdentity[];
  writingPersonas: WritingPersona[];
  userSettings: UserSettings[];
  subscriptionPlans: SubscriptionPlan[];
  userSubscriptions: UserSubscription[];
  aiGenerations: AIGeneration[];
  usageRecords: UsageRecord[];
  extensionDevices: ExtensionDevice[];
  pairingSessions: ExtensionPairingSession[];
  paymentTransactions: PaymentTransaction[];
  savedProfiles: SavedTargetProfile[];
}

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "db.json");

export const DEFAULT_PLANS: SubscriptionPlan[] = [
  {
    id: "free",
    name: "Free",
    price: 0,
    billingPeriod: "monthly",
    generationLimit: 30,
    features: [
      "30 AI comment generations / month",
      "Core writing tones (Insightful, Question, Supportive)",
      "1 Writing Persona",
      "LinkedIn, Facebook & X support",
      "Chrome Extension sync",
    ],
    allowedTones: ["insightful", "question", "supportive", "contrarian", "story", "punchy"],
    isActive: true,
  },
  {
    id: "pro",
    name: "Pro",
    price: 5,
    billingPeriod: "monthly",
    generationLimit: 500,
    features: [
      "500 AI comment generations / month",
      "All 6 writing tones",
      "Advanced Writing Persona customization",
      "Full generation history & saved replies",
      "BYOK multi-provider support (Groq, Gemini, OpenRouter, Cloudflare)",
    ],
    allowedTones: ["insightful", "question", "supportive", "contrarian", "story", "punchy"],
    isActive: true,
  },
  {
    id: "premium",
    name: "Premium",
    price: 12,
    billingPeriod: "monthly",
    generationLimit: 2500,
    features: [
      "2,500 AI comment generations / month",
      "All 6 writing tones",
      "Expanded brand voice & audience instructions",
      "Priority provider fallback",
      "Early access to Phase 2 AI growth tools",
    ],
    allowedTones: ["insightful", "question", "supportive", "contrarian", "story", "punchy"],
    isActive: true,
  },
];

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  );
}

export function getCurrentPeriod(): string {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function createInitialDb(): DatabaseSchema {
  return {
    profiles: [],
    oauthIdentities: [],
    writingPersonas: [],
    userSettings: [],
    subscriptionPlans: DEFAULT_PLANS,
    userSubscriptions: [],
    aiGenerations: [],
    usageRecords: [],
    extensionDevices: [],
    pairingSessions: [],
    paymentTransactions: [],
    savedProfiles: [],
  };
}

function readDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      profiles: parsed.profiles || [],
      oauthIdentities: parsed.oauthIdentities || [],
      writingPersonas: parsed.writingPersonas || [],
      userSettings: parsed.userSettings || [],
      subscriptionPlans:
        parsed.subscriptionPlans && parsed.subscriptionPlans.length > 0
          ? parsed.subscriptionPlans
          : DEFAULT_PLANS,
      userSubscriptions: parsed.userSubscriptions || [],
      aiGenerations: parsed.aiGenerations || [],
      usageRecords: parsed.usageRecords || [],
      extensionDevices: parsed.extensionDevices || [],
      pairingSessions: parsed.pairingSessions || [],
      paymentTransactions: parsed.paymentTransactions || [],
      savedProfiles: parsed.savedProfiles || [],
    };
  } catch {
    const fallback = createInitialDb();
    fs.writeFileSync(DB_FILE, JSON.stringify(fallback, null, 2), "utf8");
    return fallback;
  }
}

function writeDb(db: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmpFile, DB_FILE);
}

export function findProfileByEmail(email: string): Profile | null {
  const normalized = email.trim().toLowerCase();
  const db = readDb();
  return db.profiles.find((p) => p.email.toLowerCase() === normalized) || null;
}

export function findProfileById(id: string): Profile | null {
  const db = readDb();
  return db.profiles.find((p) => p.id === id) || null;
}

function ensureUserDefaults(db: DatabaseSchema, userId: string, now: string) {
  if (!db.writingPersonas.some((p) => p.userId === userId)) {
    db.writingPersonas.push({
      id: crypto.randomUUID(),
      userId,
      personaName: "Default Professional Voice",
      professionalBackground: "",
      industry: "",
      writingStyle: "Practical, conversational, peer-to-peer",
      preferredTone: "insightful",
      audience: "Professionals and builders",
      brandPositioning: "",
      customInstructions: "",
      isDefault: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  if (!db.userSettings.some((s) => s.userId === userId)) {
    db.userSettings.push({
      id: crypto.randomUUID(),
      userId,
      preferredProvider: "groq",
      preferredModel: "",
      encryptedApiKey: "",
      apiKeyHint: "",
      cloudflareAccountId: "",
      cloudflareEmail: "",
      customEndpoint: "",
      enabledLinkedIn: true,
      enabledFacebook: true,
      enabledX: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  if (!db.userSubscriptions.some((s) => s.userId === userId)) {
    db.userSubscriptions.push({
      id: crypto.randomUUID(),
      userId,
      planId: "free",
      status: "active",
      startedAt: now,
      expiresAt: null,
      createdAt: now,
      updatedAt: now,
    });
  }
}

export function resolveOAuthUser(params: {
  provider: OAuthProviderId;
  providerUserId: string;
  email?: string;
  emailVerified?: boolean;
  fullName?: string;
  avatarUrl?: string;
  username?: string;
  linkToUserId?: string;
}): { ok: true; profile: Profile; isNewUser: boolean } | { ok: false; error: string } {
  const db = readDb();
  const now = new Date().toISOString();
  const normalizedEmail = (params.email || "").trim().toLowerCase();

  const existingIdentityIdx = db.oauthIdentities.findIndex(
    (i) => i.provider === params.provider && i.providerUserId === params.providerUserId
  );

  // Case 1: Explicit account linking while already logged in
  if (params.linkToUserId) {
    const targetProfileIdx = db.profiles.findIndex((p) => p.id === params.linkToUserId);
    if (targetProfileIdx === -1) {
      return { ok: false, error: "Target user account not found." };
    }
    if (existingIdentityIdx !== -1) {
      const existingOwner = db.oauthIdentities[existingIdentityIdx].userId;
      if (existingOwner !== params.linkToUserId) {
        return {
          ok: false,
          error: `This ${params.provider} account is already linked to another Social Engage AI user.`,
        };
      }
      db.oauthIdentities[existingIdentityIdx] = {
        ...db.oauthIdentities[existingIdentityIdx],
        email: normalizedEmail || db.oauthIdentities[existingIdentityIdx].email,
        emailVerified: Boolean(params.emailVerified),
        displayName: params.fullName || db.oauthIdentities[existingIdentityIdx].displayName,
        avatarUrl: params.avatarUrl || db.oauthIdentities[existingIdentityIdx].avatarUrl,
        username: params.username || db.oauthIdentities[existingIdentityIdx].username,
        lastLoginAt: now,
      };
    } else {
      db.oauthIdentities.push({
        id: crypto.randomUUID(),
        userId: params.linkToUserId,
        provider: params.provider,
        providerUserId: params.providerUserId,
        email: normalizedEmail,
        emailVerified: Boolean(params.emailVerified),
        displayName: params.fullName || "",
        avatarUrl: params.avatarUrl || "",
        username: params.username,
        lastLoginAt: now,
        createdAt: now,
      });
    }
    writeDb(db);
    return { ok: true, profile: db.profiles[targetProfileIdx], isNewUser: false };
  }

  // Case 2: Returning user matched by verified (provider, providerUserId)
  if (existingIdentityIdx !== -1) {
    const identity = db.oauthIdentities[existingIdentityIdx];
    const profileIdx = db.profiles.findIndex((p) => p.id === identity.userId);
    if (profileIdx !== -1) {
      db.oauthIdentities[existingIdentityIdx] = {
        ...identity,
        email: normalizedEmail || identity.email,
        emailVerified: params.emailVerified ?? identity.emailVerified,
        displayName: params.fullName || identity.displayName,
        avatarUrl: params.avatarUrl || identity.avatarUrl,
        username: params.username || identity.username,
        lastLoginAt: now,
      };
      db.profiles[profileIdx] = {
        ...db.profiles[profileIdx],
        fullName: db.profiles[profileIdx].fullName || params.fullName || identity.displayName,
        avatarUrl: db.profiles[profileIdx].avatarUrl || params.avatarUrl || identity.avatarUrl,
        email: db.profiles[profileIdx].email || normalizedEmail,
        updatedAt: now,
      };
      ensureUserDefaults(db, db.profiles[profileIdx].id, now);
      writeDb(db);
      return { ok: true, profile: db.profiles[profileIdx], isNewUser: false };
    }
  }

  // Case 3: Only auto-merge with an existing account if BOTH sides have a verified email
  if (normalizedEmail && params.emailVerified === true) {
    const verifiedMatchIdx = db.profiles.findIndex(
      (p) =>
        p.email.toLowerCase() === normalizedEmail &&
        db.oauthIdentities.some((id) => id.userId === p.id && id.emailVerified)
    );
    if (verifiedMatchIdx !== -1) {
      const targetUser = db.profiles[verifiedMatchIdx];
      db.oauthIdentities.push({
        id: crypto.randomUUID(),
        userId: targetUser.id,
        provider: params.provider,
        providerUserId: params.providerUserId,
        email: normalizedEmail,
        emailVerified: true,
        displayName: params.fullName || "",
        avatarUrl: params.avatarUrl || "",
        username: params.username,
        lastLoginAt: now,
        createdAt: now,
      });
      ensureUserDefaults(db, targetUser.id, now);
      writeDb(db);
      return { ok: true, profile: targetUser, isNewUser: false };
    }
  }

  // Case 4: First-time authentication -> create unified account
  const userId = crypto.randomUUID();
  const isFirstUser = db.profiles.length === 0;
  const isEnvAdmin =
    Boolean(normalizedEmail) &&
    Boolean(process.env.ADMIN_EMAIL) &&
    process.env.ADMIN_EMAIL!.trim().toLowerCase() === normalizedEmail;

  const fallbackName =
    params.fullName?.trim() ||
    (params.username ? `@${params.username}` : "") ||
    (normalizedEmail ? normalizedEmail.split("@")[0] : "") ||
    `${params.provider.toUpperCase()} User`;

  const profile: Profile = {
    id: userId,
    email: normalizedEmail,
    fullName: fallbackName,
    avatarUrl: params.avatarUrl || "",
    role: isFirstUser || isEnvAdmin ? "admin" : "user",
    createdAt: now,
    updatedAt: now,
  };

  db.profiles.push(profile);
  db.oauthIdentities.push({
    id: crypto.randomUUID(),
    userId,
    provider: params.provider,
    providerUserId: params.providerUserId,
    email: normalizedEmail,
    emailVerified: Boolean(params.emailVerified),
    displayName: fallbackName,
    avatarUrl: params.avatarUrl || "",
    username: params.username,
    lastLoginAt: now,
    createdAt: now,
  });

  ensureUserDefaults(db, userId, now);
  writeDb(db);

  return { ok: true, profile, isNewUser: true };
}

export function listUserOAuthIdentities(userId: string): OAuthIdentity[] {
  const db = readDb();
  return db.oauthIdentities.filter((i) => i.userId === userId);
}

export function unlinkOAuthIdentity(
  userId: string,
  provider: OAuthProviderId
): { ok: boolean; error?: string } {
  const db = readDb();
  const userIdentities = db.oauthIdentities.filter((i) => i.userId === userId);
  if (userIdentities.length <= 1) {
    return {
      ok: false,
      error: "You cannot disconnect your only remaining sign-in provider.",
    };
  }
  const idx = db.oauthIdentities.findIndex(
    (i) => i.userId === userId && i.provider === provider
  );
  if (idx === -1) {
    return { ok: false, error: "Provider connection not found." };
  }
  db.oauthIdentities.splice(idx, 1);
  writeDb(db);
  return { ok: true };
}

export function updateProfile(
  userId: string,
  updates: { fullName?: string; avatarUrl?: string }
): Profile | null {
  const db = readDb();
  const idx = db.profiles.findIndex((p) => p.id === userId);
  if (idx === -1) return null;
  db.profiles[idx] = {
    ...db.profiles[idx],
    ...(updates.fullName !== undefined ? { fullName: updates.fullName.trim() } : {}),
    ...(updates.avatarUrl !== undefined ? { avatarUrl: updates.avatarUrl.trim() } : {}),
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
  return db.profiles[idx];
}

export function getWritingPersona(userId: string): WritingPersona {
  const db = readDb();
  const existing = db.writingPersonas.find((p) => p.userId === userId);
  if (existing) return existing;

  const now = new Date().toISOString();
  const created: WritingPersona = {
    id: crypto.randomUUID(),
    userId,
    personaName: "Default Professional Voice",
    professionalBackground: "",
    industry: "",
    writingStyle: "Practical, conversational, peer-to-peer",
    preferredTone: "insightful",
    audience: "Professionals and builders",
    brandPositioning: "",
    customInstructions: "",
    isDefault: true,
    createdAt: now,
    updatedAt: now,
  };
  db.writingPersonas.push(created);
  writeDb(db);
  return created;
}

export function upsertWritingPersona(
  userId: string,
  input: Partial<
    Omit<WritingPersona, "id" | "userId" | "isDefault" | "createdAt" | "updatedAt">
  >
): WritingPersona {
  const db = readDb();
  const idx = db.writingPersonas.findIndex((p) => p.userId === userId);
  const now = new Date().toISOString();

  if (idx === -1) {
    const created: WritingPersona = {
      id: crypto.randomUUID(),
      userId,
      personaName: input.personaName?.trim() || "Default Professional Voice",
      professionalBackground: input.professionalBackground?.trim() || "",
      industry: input.industry?.trim() || "",
      writingStyle: input.writingStyle?.trim() || "Practical, conversational, peer-to-peer",
      preferredTone: input.preferredTone || "insightful",
      audience: input.audience?.trim() || "",
      brandPositioning: input.brandPositioning?.trim() || "",
      customInstructions: input.customInstructions?.trim() || "",
      isDefault: true,
      createdAt: now,
      updatedAt: now,
    };
    db.writingPersonas.push(created);
    writeDb(db);
    return created;
  }

  db.writingPersonas[idx] = {
    ...db.writingPersonas[idx],
    ...(input.personaName !== undefined ? { personaName: input.personaName.trim() } : {}),
    ...(input.professionalBackground !== undefined
      ? { professionalBackground: input.professionalBackground.trim() }
      : {}),
    ...(input.industry !== undefined ? { industry: input.industry.trim() } : {}),
    ...(input.writingStyle !== undefined ? { writingStyle: input.writingStyle.trim() } : {}),
    ...(input.preferredTone !== undefined ? { preferredTone: input.preferredTone } : {}),
    ...(input.audience !== undefined ? { audience: input.audience.trim() } : {}),
    ...(input.brandPositioning !== undefined
      ? { brandPositioning: input.brandPositioning.trim() }
      : {}),
    ...(input.customInstructions !== undefined
      ? { customInstructions: input.customInstructions.trim() }
      : {}),
    updatedAt: now,
  };
  writeDb(db);
  return db.writingPersonas[idx];
}

export function getUserSettings(userId: string): UserSettings {
  const db = readDb();
  const existing = db.userSettings.find((s) => s.userId === userId);
  if (existing) return existing;

  const now = new Date().toISOString();
  const created: UserSettings = {
    id: crypto.randomUUID(),
    userId,
    preferredProvider: "groq",
    preferredModel: "",
    encryptedApiKey: "",
    apiKeyHint: "",
    cloudflareAccountId: "",
    cloudflareEmail: "",
    customEndpoint: "",
    enabledLinkedIn: true,
    enabledFacebook: true,
    enabledX: true,
    createdAt: now,
    updatedAt: now,
  };
  db.userSettings.push(created);
  writeDb(db);
  return created;
}

export function updateUserSettings(
  userId: string,
  updates: Partial<Omit<UserSettings, "id" | "userId" | "createdAt" | "updatedAt">>
): UserSettings {
  const db = readDb();
  let idx = db.userSettings.findIndex((s) => s.userId === userId);
  if (idx === -1) {
    getUserSettings(userId);
    const refreshed = readDb();
    idx = refreshed.userSettings.findIndex((s) => s.userId === userId);
    refreshed.userSettings[idx] = {
      ...refreshed.userSettings[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    writeDb(refreshed);
    return refreshed.userSettings[idx];
  }

  db.userSettings[idx] = {
    ...db.userSettings[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
  return db.userSettings[idx];
}

export function getSubscriptionPlans(includeInactive = false): SubscriptionPlan[] {
  const db = readDb();
  return includeInactive
    ? db.subscriptionPlans
    : db.subscriptionPlans.filter((p) => p.isActive);
}

export function updateSubscriptionPlan(
  planId: PlanId,
  updates: Partial<Omit<SubscriptionPlan, "id">>
): SubscriptionPlan | null {
  const db = readDb();
  const idx = db.subscriptionPlans.findIndex((p) => p.id === planId);
  if (idx === -1) return null;
  db.subscriptionPlans[idx] = {
    ...db.subscriptionPlans[idx],
    ...updates,
  };
  writeDb(db);
  return db.subscriptionPlans[idx];
}

export function getUserSubscription(userId: string): UserSubscription {
  const db = readDb();
  const existing = db.userSubscriptions.find((s) => s.userId === userId);
  if (existing) return existing;

  const now = new Date().toISOString();
  const created: UserSubscription = {
    id: crypto.randomUUID(),
    userId,
    planId: "free",
    status: "active",
    startedAt: now,
    expiresAt: null,
    createdAt: now,
    updatedAt: now,
  };
  db.userSubscriptions.push(created);
  writeDb(db);
  return created;
}

export function setUserSubscriptionPlan(userId: string, planId: PlanId): UserSubscription {
  const db = readDb();
  const idx = db.userSubscriptions.findIndex((s) => s.userId === userId);
  const now = new Date().toISOString();
  if (idx === -1) {
    const created: UserSubscription = {
      id: crypto.randomUUID(),
      userId,
      planId,
      status: "active",
      startedAt: now,
      expiresAt: null,
      createdAt: now,
      updatedAt: now,
    };
    db.userSubscriptions.push(created);
    writeDb(db);
    return created;
  }

  db.userSubscriptions[idx] = {
    ...db.userSubscriptions[idx],
    planId,
    status: "active",
    startedAt: now,
    updatedAt: now,
  };
  writeDb(db);
  return db.userSubscriptions[idx];
}

export function getUserUsageSummary(userId: string): UsageSummary {
  const db = readDb();
  const period = getCurrentPeriod();
  const sub = db.userSubscriptions.find((s) => s.userId === userId);
  const planId: PlanId = sub?.planId || "free";
  const plan =
    db.subscriptionPlans.find((p) => p.id === planId) ||
    DEFAULT_PLANS.find((p) => p.id === "free")!;

  const used = db.usageRecords
    .filter((r) => r.userId === userId && r.subscriptionPeriod === period)
    .reduce((sum, r) => sum + r.quantity, 0);

  const remaining = Math.max(0, plan.generationLimit - used);

  return {
    period,
    used,
    limit: plan.generationLimit,
    remaining,
    planId: plan.id,
    planName: plan.name,
    allowedTones: plan.allowedTones,
    isLimitReached: used >= plan.generationLimit,
  };
}

export function recordGenerationAndUsage(params: {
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
}): { generation: AIGeneration; usage: UsageSummary } {
  const db = readDb();
  const now = new Date().toISOString();
  const period = getCurrentPeriod();

  const generation: AIGeneration = {
    id: crypto.randomUUID(),
    userId: params.userId,
    platform: params.platform,
    tone: params.tone,
    postAuthor: params.postAuthor,
    inputContent: params.inputContent,
    replyToContent: params.replyToContent,
    generatedContent: params.generatedContent,
    provider: params.provider,
    model: params.model,
    mode: params.mode,
    source: params.source,
    isSaved: false,
    createdAt: now,
  };

  const usageRecord: UsageRecord = {
    id: crypto.randomUUID(),
    userId: params.userId,
    actionType: "comment_generation",
    quantity: 1,
    platform: params.platform,
    tone: params.tone,
    provider: params.provider,
    source: params.source,
    subscriptionPeriod: period,
    createdAt: now,
  };

  db.aiGenerations.unshift(generation);
  // Keep latest 500 generations per DB in local dev to avoid unbounded growth
  if (db.aiGenerations.length > 2000) {
    db.aiGenerations = db.aiGenerations.slice(0, 2000);
  }
  db.usageRecords.push(usageRecord);
  writeDb(db);

  return {
    generation,
    usage: getUserUsageSummary(params.userId),
  };
}

export function listUserGenerations(userId: string, limit = 30): AIGeneration[] {
  const db = readDb();
  return db.aiGenerations.filter((g) => g.userId === userId).slice(0, limit);
}

export function toggleSavedGeneration(
  userId: string,
  generationId: string,
  isSaved: boolean
): AIGeneration | null {
  const db = readDb();
  const idx = db.aiGenerations.findIndex(
    (g) => g.id === generationId && g.userId === userId
  );
  if (idx === -1) return null;
  db.aiGenerations[idx] = { ...db.aiGenerations[idx], isSaved };
  writeDb(db);
  return db.aiGenerations[idx];
}

export function listUserUsageRecords(userId: string, limit = 50): UsageRecord[] {
  const db = readDb();
  return db.usageRecords
    .filter((r) => r.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

export function registerExtensionDevice(params: {
  userId: string;
  deviceIdentifier: string;
  deviceName: string;
}): ExtensionDevice {
  const db = readDb();
  const now = new Date().toISOString();
  const idx = db.extensionDevices.findIndex(
    (d) =>
      d.userId === params.userId && d.deviceIdentifier === params.deviceIdentifier
  );
  if (idx !== -1) {
    db.extensionDevices[idx] = {
      ...db.extensionDevices[idx],
      deviceName: params.deviceName || db.extensionDevices[idx].deviceName,
      lastSeenAt: now,
      revokedAt: null,
    };
    writeDb(db);
    return db.extensionDevices[idx];
  }

  const device: ExtensionDevice = {
    id: crypto.randomUUID(),
    userId: params.userId,
    deviceName: params.deviceName || "Chrome Browser",
    deviceIdentifier: params.deviceIdentifier,
    lastSeenAt: now,
    revokedAt: null,
    createdAt: now,
  };
  db.extensionDevices.push(device);
  writeDb(db);
  return device;
}

export function listExtensionDevices(userId: string): ExtensionDevice[] {
  const db = readDb();
  return db.extensionDevices.filter((d) => d.userId === userId && !d.revokedAt);
}

export function revokeExtensionDevice(userId: string, deviceId: string): boolean {
  const db = readDb();
  const idx = db.extensionDevices.findIndex(
    (d) => d.id === deviceId && d.userId === userId
  );
  if (idx === -1) return false;
  db.extensionDevices[idx] = {
    ...db.extensionDevices[idx],
    revokedAt: new Date().toISOString(),
  };
  writeDb(db);
  return true;
}

export function isExtensionDeviceActive(userId: string, deviceIdentifier?: string): boolean {
  if (!deviceIdentifier) return true;
  const db = readDb();
  const device = db.extensionDevices.find(
    (d) => d.userId === userId && d.deviceIdentifier === deviceIdentifier
  );
  if (!device) return false;
  return !device.revokedAt;
}

export function createPairingSession(params: {
  code: string;
  deviceName: string;
  deviceIdentifier: string;
}): ExtensionPairingSession {
  const db = readDb();
  const now = Date.now();
  // Clean expired sessions
  db.pairingSessions = db.pairingSessions.filter(
    (s) => new Date(s.expiresAt).getTime() > now
  );
  const session: ExtensionPairingSession = {
    code: params.code,
    deviceName: params.deviceName,
    deviceIdentifier: params.deviceIdentifier,
    status: "pending",
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 5 * 60 * 1000).toISOString(),
  };
  db.pairingSessions.push(session);
  writeDb(db);
  return session;
}

export function approvePairingSession(params: {
  code: string;
  userId: string;
  accessToken: string;
}): ExtensionPairingSession | null {
  const db = readDb();
  const now = Date.now();
  const idx = db.pairingSessions.findIndex(
    (s) => s.code === params.code && new Date(s.expiresAt).getTime() > now
  );
  if (idx === -1) return null;
  db.pairingSessions[idx] = {
    ...db.pairingSessions[idx],
    status: "approved",
    userId: params.userId,
    accessToken: params.accessToken,
  };
  writeDb(db);
  return db.pairingSessions[idx];
}

export function consumePairingSession(code: string): ExtensionPairingSession | null {
  const db = readDb();
  const now = Date.now();
  const idx = db.pairingSessions.findIndex(
    (s) => s.code === code && new Date(s.expiresAt).getTime() > now
  );
  if (idx === -1) return null;
  const session = db.pairingSessions[idx];
  if (session.status !== "approved" || !session.accessToken) {
    return session;
  }
  const result = { ...session };
  db.pairingSessions[idx] = {
    ...session,
    status: "consumed",
    accessToken: undefined,
  };
  writeDb(db);
  return result;
}

// ==========================================
// ADMIN QUERIES (Server-side RBAC protected)
// ==========================================
export function getAdminOverview() {
  const db = readDb();
  const period = getCurrentPeriod();

  const platformCounts: Record<string, number> = {
    linkedin: 0,
    facebook: 0,
    x: 0,
  };
  const providerCounts: Record<string, number> = {};

  for (const g of db.aiGenerations) {
    platformCounts[g.platform] = (platformCounts[g.platform] || 0) + 1;
    providerCounts[g.provider] = (providerCounts[g.provider] || 0) + 1;
  }

  const monthlyGenerations = db.usageRecords
    .filter((r) => r.subscriptionPeriod === period)
    .reduce((sum, r) => sum + r.quantity, 0);

  const users = db.profiles.map((p) => {
    const sub = db.userSubscriptions.find((s) => s.userId === p.id);
    const usage = getUserUsageSummary(p.id);
    return {
      id: p.id,
      email: p.email,
      fullName: p.fullName,
      role: p.role,
      planId: sub?.planId || "free",
      monthlyUsed: usage.used,
      monthlyLimit: usage.limit,
      createdAt: p.createdAt,
    };
  });

  return {
    totalUsers: db.profiles.length,
    totalGenerations: db.aiGenerations.length,
    monthlyGenerations,
    activeExtensionDevices: db.extensionDevices.filter((d) => !d.revokedAt).length,
    platformCounts,
    providerCounts,
    plans: db.subscriptionPlans,
    users,
    storageMode: isSupabaseConfigured() ? "supabase" : "local-json",
  };
}

export function setUserRole(userId: string, role: "user" | "admin"): Profile | null {
  const db = readDb();
  const idx = db.profiles.findIndex((p) => p.id === userId);
  if (idx === -1) return null;
  db.profiles[idx] = {
    ...db.profiles[idx],
    role,
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
  return db.profiles[idx];
}

// ==========================================
// PAYMENT TRANSACTIONS & CHECKOUT
// ==========================================
export function createPaymentTransaction(params: {
  userId: string;
  planId: PlanId;
  amount: number;
  paymentMethod: PaymentMethodId;
  gateway: PaymentGatewayId;
}): PaymentTransaction {
  const db = readDb();
  const now = new Date().toISOString();
  const tx: PaymentTransaction = {
    id: crypto.randomUUID(),
    tranId: `SEA-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
    userId: params.userId,
    planId: params.planId,
    amount: params.amount,
    currency: "USD",
    paymentMethod: params.paymentMethod,
    gateway: params.gateway,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  };
  db.paymentTransactions.unshift(tx);
  writeDb(db);
  return tx;
}

export function getPaymentTransactionByTranId(tranId: string): PaymentTransaction | null {
  const db = readDb();
  return db.paymentTransactions.find((t) => t.tranId === tranId) || null;
}

export function listUserTransactions(userId: string, limit = 20): PaymentTransaction[] {
  const db = readDb();
  return db.paymentTransactions.filter((t) => t.userId === userId).slice(0, limit);
}

export function completePaymentTransaction(
  tranId: string,
  gatewayValId?: string
): { transaction: PaymentTransaction; subscription: UserSubscription } | null {
  const db = readDb();
  const idx = db.paymentTransactions.findIndex((t) => t.tranId === tranId);
  if (idx === -1) return null;

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const tx = db.paymentTransactions[idx];

  db.paymentTransactions[idx] = {
    ...tx,
    status: "paid",
    gatewayValId: gatewayValId || tx.gatewayValId,
    updatedAt: now.toISOString(),
  };

  const subIdx = db.userSubscriptions.findIndex((s) => s.userId === tx.userId);
  let subscription: UserSubscription;
  if (subIdx === -1) {
    subscription = {
      id: crypto.randomUUID(),
      userId: tx.userId,
      planId: tx.planId,
      status: "active",
      startedAt: now.toISOString(),
      expiresAt,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    db.userSubscriptions.push(subscription);
  } else {
    subscription = {
      ...db.userSubscriptions[subIdx],
      planId: tx.planId,
      status: "active",
      startedAt: now.toISOString(),
      expiresAt,
      updatedAt: now.toISOString(),
    };
    db.userSubscriptions[subIdx] = subscription;
  }

  writeDb(db);
  return { transaction: db.paymentTransactions[idx], subscription };
}

export function updatePaymentTransactionStatus(
  tranId: string,
  status: "failed" | "canceled"
): PaymentTransaction | null {
  const db = readDb();
  const idx = db.paymentTransactions.findIndex((t) => t.tranId === tranId);
  if (idx === -1) return null;
  db.paymentTransactions[idx] = {
    ...db.paymentTransactions[idx],
    status,
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
  return db.paymentTransactions[idx];
}

// ==========================================
// SAVED TARGET PROFILES (MAX 50 PER USER)
// ==========================================
export function listSavedProfiles(userId: string): SavedTargetProfile[] {
  const db = readDb();
  return db.savedProfiles
    .filter((p) => p.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function createSavedProfile(params: {
  userId: string;
  name: string;
  platform: TargetProfilePlatform;
  profileUrl: string;
  notes?: string;
}):
  | { ok: true; profile: SavedTargetProfile }
  | { ok: false; error: string; status: number } {
  const db = readDb();
  const existing = db.savedProfiles.filter((p) => p.userId === params.userId);
  if (existing.length >= MAX_SAVED_PROFILES) {
    return {
      ok: false,
      error: `Limit reached: You can save up to ${MAX_SAVED_PROFILES} target profiles. Delete an existing profile to add a new one.`,
      status: 403,
    };
  }

  const now = new Date().toISOString();
  const profile: SavedTargetProfile = {
    id: crypto.randomUUID(),
    userId: params.userId,
    name: params.name.trim(),
    platform: params.platform,
    profileUrl: params.profileUrl.trim(),
    notes: (params.notes || "").trim(),
    createdAt: now,
    updatedAt: now,
  };

  db.savedProfiles.unshift(profile);
  writeDb(db);
  return { ok: true, profile };
}

export function updateSavedProfile(
  userId: string,
  id: string,
  updates: {
    name?: string;
    platform?: TargetProfilePlatform;
    profileUrl?: string;
    notes?: string;
  }
): SavedTargetProfile | null {
  const db = readDb();
  const idx = db.savedProfiles.findIndex((p) => p.id === id && p.userId === userId);
  if (idx === -1) return null;

  db.savedProfiles[idx] = {
    ...db.savedProfiles[idx],
    ...(updates.name !== undefined ? { name: updates.name.trim() } : {}),
    ...(updates.platform !== undefined ? { platform: updates.platform } : {}),
    ...(updates.profileUrl !== undefined ? { profileUrl: updates.profileUrl.trim() } : {}),
    ...(updates.notes !== undefined ? { notes: updates.notes.trim() } : {}),
    updatedAt: new Date().toISOString(),
  };
  writeDb(db);
  return db.savedProfiles[idx];
}

export function deleteSavedProfile(userId: string, id: string): boolean {
  const db = readDb();
  const idx = db.savedProfiles.findIndex((p) => p.id === id && p.userId === userId);
  if (idx === -1) return false;
  db.savedProfiles.splice(idx, 1);
  writeDb(db);
  return true;
}
