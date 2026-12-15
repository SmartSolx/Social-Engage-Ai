import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { hashPassword } from "@/lib/crypto";
import type {
  AIGeneration,
  ExtensionDevice,
  ExtensionPairingSession,
  PlanId,
  Profile,
  SubscriptionPlan,
  UsageRecord,
  UsageSummary,
  UserSettings,
  UserSubscription,
  WritingPersona,
} from "@/lib/db/types";
import type { SocialPlatform, ToneId } from "@/lib/tones";

interface PasswordResetEntry {
  email: string;
  code: string;
  expiresAt: string;
}

interface DatabaseSchema {
  profiles: Profile[];
  writingPersonas: WritingPersona[];
  userSettings: UserSettings[];
  subscriptionPlans: SubscriptionPlan[];
  userSubscriptions: UserSubscription[];
  aiGenerations: AIGeneration[];
  usageRecords: UsageRecord[];
  extensionDevices: ExtensionDevice[];
  pairingSessions: ExtensionPairingSession[];
  passwordResets: PasswordResetEntry[];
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
    writingPersonas: [],
    userSettings: [],
    subscriptionPlans: DEFAULT_PLANS,
    userSubscriptions: [],
    aiGenerations: [],
    usageRecords: [],
    extensionDevices: [],
    pairingSessions: [],
    passwordResets: [],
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
      passwordResets: parsed.passwordResets || [],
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

export function createUserAccount(params: {
  email: string;
  password: string;
  fullName: string;
  role?: "user" | "admin";
}): Profile {
  const db = readDb();
  const normalizedEmail = params.email.trim().toLowerCase();
  if (db.profiles.some((p) => p.email.toLowerCase() === normalizedEmail)) {
    throw new Error("An account with this email already exists.");
  }

  const now = new Date().toISOString();
  const userId = crypto.randomUUID();
  // First registered user becomes admin automatically unless role explicitly provided,
  // or if email matches ADMIN_EMAIL env var.
  const isFirstUser = db.profiles.length === 0;
  const isEnvAdmin =
    process.env.ADMIN_EMAIL &&
    process.env.ADMIN_EMAIL.trim().toLowerCase() === normalizedEmail;
  const role = params.role || (isFirstUser || isEnvAdmin ? "admin" : "user");

  const profile: Profile = {
    id: userId,
    email: normalizedEmail,
    passwordHash: hashPassword(params.password),
    fullName: params.fullName.trim() || normalizedEmail.split("@")[0],
    avatarUrl: "",
    role,
    createdAt: now,
    updatedAt: now,
  };

  const defaultPersona: WritingPersona = {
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

  const defaultSettings: UserSettings = {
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

  const defaultSub: UserSubscription = {
    id: crypto.randomUUID(),
    userId,
    planId: "free",
    status: "active",
    startedAt: now,
    expiresAt: null,
    createdAt: now,
    updatedAt: now,
  };

  db.profiles.push(profile);
  db.writingPersonas.push(defaultPersona);
  db.userSettings.push(defaultSettings);
  db.userSubscriptions.push(defaultSub);
  writeDb(db);

  return profile;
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

export function createPasswordResetCode(email: string): { code: string; expiresAt: string } | null {
  const db = readDb();
  const normalized = email.trim().toLowerCase();
  const user = db.profiles.find((p) => p.email.toLowerCase() === normalized);
  if (!user) return null;

  const now = Date.now();
  const code = String(crypto.randomInt(100000, 999999));
  const expiresAt = new Date(now + 15 * 60 * 1000).toISOString();

  db.passwordResets = (db.passwordResets || []).filter(
    (r) => r.email.toLowerCase() !== normalized && new Date(r.expiresAt).getTime() > now
  );
  db.passwordResets.push({ email: normalized, code, expiresAt });
  writeDb(db);
  return { code, expiresAt };
}

export function resetPasswordWithCode(
  email: string,
  code: string,
  newPassword: string
): boolean {
  const db = readDb();
  const normalized = email.trim().toLowerCase();
  const now = Date.now();

  const matchIdx = (db.passwordResets || []).findIndex(
    (r) =>
      r.email.toLowerCase() === normalized &&
      r.code === code.trim() &&
      new Date(r.expiresAt).getTime() > now
  );
  if (matchIdx === -1) return false;

  const userIdx = db.profiles.findIndex((p) => p.email.toLowerCase() === normalized);
  if (userIdx === -1) return false;

  db.profiles[userIdx] = {
    ...db.profiles[userIdx],
    passwordHash: hashPassword(newPassword),
    updatedAt: new Date(now).toISOString(),
  };
  db.passwordResets.splice(matchIdx, 1);
  writeDb(db);
  return true;
}
