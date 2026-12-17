import {
  buildSystemPrompt,
  buildUserPrompt,
  type CommentContextInput,
  type PersonaPromptInput,
  type ToneId,
} from "@/lib/tones";
import type { AIProviderId } from "@/lib/db/types";

export const DEFAULT_MODELS: Record<AIProviderId, string> = {
  groq: "llama-3.1-8b-instant",
  gemini: "gemini-2.5-flash",
  openrouter: "openrouter/free",
  cloudflare: "@cf/meta/llama-3.1-8b-instruct",
  custom: "llama-3.1-8b-instant",
};

export const PROVIDER_CATALOG: Array<{
  id: AIProviderId;
  name: string;
  badge: string;
  freeTierNote: string;
  defaultModel: string;
}> = [
  {
    id: "groq",
    name: "Groq",
    badge: "Fastest Free Tier",
    freeTierNote: "Free tier available at console.groq.com (subject to Groq rate limits).",
    defaultModel: DEFAULT_MODELS.groq,
  },
  {
    id: "gemini",
    name: "Google Gemini (AI Studio)",
    badge: "Generous Free Tier",
    freeTierNote: "Free tier available via aistudio.google.com (subject to Google quotas).",
    defaultModel: DEFAULT_MODELS.gemini,
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    badge: "Multi-Model :free",
    freeTierNote: "Supports :free models via openrouter.ai (daily quota applies).",
    defaultModel: DEFAULT_MODELS.openrouter,
  },
  {
    id: "cloudflare",
    name: "Cloudflare Workers AI",
    badge: "10k Neurons/day Free",
    freeTierNote: "Free daily Neurons quota on Cloudflare Workers AI.",
    defaultModel: DEFAULT_MODELS.cloudflare,
  },
  {
    id: "custom",
    name: "Custom OpenAI-Compatible",
    badge: "BYO Endpoint / Ollama",
    freeTierNote: "Connect any OpenAI-compatible API or self-hosted endpoint.",
    defaultModel: DEFAULT_MODELS.custom,
  },
];

export interface ProviderCredentials {
  provider: AIProviderId;
  apiKey: string;
  model?: string;
  cloudflareAccountId?: string;
  cloudflareEmail?: string;
  customEndpoint?: string;
}

export interface GenerateCommentResult {
  comment: string;
  mode: "live" | "demo";
  provider: string;
  model: string;
}

const modelCache: {
  gemini: { list: string[] | null; at: number };
  groq: { list: string[] | null; at: number };
  openrouter: { list: string[] | null; at: number };
} = {
  gemini: { list: null, at: 0 },
  groq: { list: null, at: 0 },
  openrouter: { list: null, at: 0 },
};

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cleanModelOutput(text: string): string {
  return (text || "")
    .trim()
    .replace(/^["'“”]+|["'“”]+$/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function ensureCompleteSentence(text: string): string {
  const cleaned = cleanModelOutput(text);
  if (!cleaned) return "";
  if (/[.!?]$/.test(cleaned)) return cleaned;

  const lastBoundary = Math.max(
    cleaned.lastIndexOf("."),
    cleaned.lastIndexOf("!"),
    cleaned.lastIndexOf("?")
  );
  if (lastBoundary > 20) {
    return cleaned.slice(0, lastBoundary + 1).trim();
  }
  return cleaned;
}

class ProviderApiError extends Error {
  status: number;
  constructor(message: string, status = 500) {
    super(message);
    this.status = status;
  }
}

function extractApiErrorMessage(data: Record<string, unknown>, status: number): string {
  const errObj = data?.error as { message?: string } | undefined;
  if (errObj?.message) return errObj.message;
  const errorsArr = data?.errors as Array<{ message?: string }> | undefined;
  if (Array.isArray(errorsArr) && errorsArr[0]?.message) return errorsArr[0].message;
  if (typeof data?.message === "string" && data.message) return data.message;
  return `API error (${status})`;
}

async function fetchWithTimeout(url: string, options: RequestInit = {}, timeoutMs = 15000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new ProviderApiError("Request timed out. The AI provider may be busy—please try again.", 504);
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function isRetryableStatus(status: number, message = ""): boolean {
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 404) {
    return true;
  }
  return /(high demand|overloaded|unavailable|rate limit|quota|not found|does not exist|do not have access|no longer available|empty response|try again later)/i.test(
    message
  );
}

async function requestOpenAIChat(params: {
  endpoint: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  extraHeaders?: Record<string, string>;
  useBearer?: boolean;
  maxTokens?: number;
  disableReasoning?: boolean;
}): Promise<string> {
  const {
    endpoint,
    apiKey,
    model,
    systemPrompt,
    userPrompt,
    extraHeaders = {},
    useBearer = true,
    maxTokens = 400,
    disableReasoning = false,
  } = params;

  const body: Record<string, unknown> = {
    model,
    temperature: 0.75,
    max_tokens: maxTokens,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
  };

  if (disableReasoning) {
    body.reasoning = { effort: "none" };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(useBearer ? { Authorization: `Bearer ${apiKey}` } : {}),
    ...extraHeaders,
  };

  const res = await fetchWithTimeout(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    const message = extractApiErrorMessage(data, res.status);
    if (res.status === 400 && disableReasoning && /reasoning/i.test(message)) {
      return requestOpenAIChat({ ...params, disableReasoning: false });
    }
    throw new ProviderApiError(message, res.status);
  }

  const choices = data?.choices as Array<{ message?: { content?: string } }> | undefined;
  const rawContent = choices?.[0]?.message?.content;
  const content = typeof rawContent === "string" ? rawContent.trim() : "";
  if (!content) {
    throw new ProviderApiError("Provider returned an empty response.", 502);
  }

  return ensureCompleteSentence(content);
}

async function discoverGroqModels(apiKey: string, excludeModel: string): Promise<string[]> {
  const now = Date.now();
  if (modelCache.groq.list && now - modelCache.groq.at < 10 * 60 * 1000) {
    return modelCache.groq.list.filter((m) => m !== excludeModel);
  }
  try {
    const res = await fetchWithTimeout("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as { data?: Array<{ id?: string }> };
    const models = (data?.data || [])
      .map((m) => m.id || "")
      .filter(
        (id) =>
          Boolean(id) &&
          !/(whisper|tts|guard|safeguard|orpheus|playai|distil-whisper|allam)/i.test(id)
      );
    modelCache.groq = { list: models, at: now };
    return models.filter((m) => m !== excludeModel).slice(0, 4);
  } catch {
    return [];
  }
}

async function callGroq(apiKey: string, model: string, systemPrompt: string, userPrompt: string) {
  let primaryError: Error | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const text = await requestOpenAIChat({
        endpoint: "https://api.groq.com/openai/v1/chat/completions",
        apiKey,
        model,
        systemPrompt,
        userPrompt,
        maxTokens: 350,
      });
      return { text, usedModel: model };
    } catch (err) {
      const apiErr = err instanceof ProviderApiError ? err : new ProviderApiError(String(err), 500);
      primaryError = apiErr;
      if (!isRetryableStatus(apiErr.status, apiErr.message)) throw apiErr;
      if (attempt === 0 && !/does not exist|not found|access/i.test(apiErr.message)) {
        await delay(500);
        continue;
      }
      break;
    }
  }

  const fallbacks = await discoverGroqModels(apiKey, model);
  for (const fallbackModel of fallbacks) {
    try {
      const text = await requestOpenAIChat({
        endpoint: "https://api.groq.com/openai/v1/chat/completions",
        apiKey,
        model: fallbackModel,
        systemPrompt,
        userPrompt,
        maxTokens: 350,
      });
      return { text, usedModel: fallbackModel };
    } catch (err) {
      const apiErr = err instanceof ProviderApiError ? err : new ProviderApiError(String(err), 500);
      if (!isRetryableStatus(apiErr.status, apiErr.message)) throw apiErr;
    }
  }
  throw primaryError || new ProviderApiError("Groq request failed.", 502);
}

async function discoverOpenRouterFreeModels(excludeModel: string): Promise<string[]> {
  const now = Date.now();
  if (modelCache.openrouter.list && now - modelCache.openrouter.at < 10 * 60 * 1000) {
    return modelCache.openrouter.list.filter((m) => m !== excludeModel);
  }
  try {
    const res = await fetchWithTimeout("https://openrouter.ai/api/v1/models");
    if (!res.ok) return [];
    const data = (await res.json()) as {
      data?: Array<{ id?: string; pricing?: { prompt?: string; completion?: string } }>;
    };
    const models = (data?.data || [])
      .filter(
        (m) =>
          typeof m.id === "string" &&
          (m.id.endsWith(":free") ||
            (m.pricing?.prompt === "0" && m.pricing?.completion === "0"))
      )
      .map((m) => m.id as string);
    modelCache.openrouter = { list: models, at: now };
    return models.filter((m) => m !== excludeModel).slice(0, 4);
  } catch {
    return [];
  }
}

async function callOpenRouter(apiKey: string, model: string, systemPrompt: string, userPrompt: string) {
  const extraHeaders = {
    "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    "X-Title": "Social Engage AI",
  };
  let primaryError: Error | null = null;
  try {
    const text = await requestOpenAIChat({
      endpoint: "https://openrouter.ai/api/v1/chat/completions",
      apiKey,
      model,
      systemPrompt,
      userPrompt,
      extraHeaders,
      maxTokens: 1024,
      disableReasoning: true,
    });
    return { text, usedModel: model };
  } catch (err) {
    const apiErr = err instanceof ProviderApiError ? err : new ProviderApiError(String(err), 500);
    primaryError = apiErr;
    if (!isRetryableStatus(apiErr.status, apiErr.message)) throw apiErr;
  }

  const fallbacks = await discoverOpenRouterFreeModels(model);
  for (const fallbackModel of fallbacks) {
    try {
      const text = await requestOpenAIChat({
        endpoint: "https://openrouter.ai/api/v1/chat/completions",
        apiKey,
        model: fallbackModel,
        systemPrompt,
        userPrompt,
        extraHeaders,
        maxTokens: 1024,
        disableReasoning: true,
      });
      return { text, usedModel: fallbackModel };
    } catch (err) {
      const apiErr = err instanceof ProviderApiError ? err : new ProviderApiError(String(err), 500);
      if (!isRetryableStatus(apiErr.status, apiErr.message)) throw apiErr;
    }
  }
  throw primaryError || new ProviderApiError("OpenRouter free models are currently busy.", 502);
}

async function callCloudflare(params: {
  accountId: string;
  email: string;
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
}) {
  if (!params.accountId) {
    throw new ProviderApiError("Cloudflare Account ID is required.", 400);
  }
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
    params.accountId
  )}/ai/v1/chat/completions`;
  const useGlobalKey = Boolean(params.email);
  const extraHeaders: Record<string, string> = useGlobalKey
    ? { "X-Auth-Email": params.email, "X-Auth-Key": params.apiKey }
    : {};

  const text = await requestOpenAIChat({
    endpoint,
    apiKey: params.apiKey,
    model: params.model,
    systemPrompt: params.systemPrompt,
    userPrompt: params.userPrompt,
    extraHeaders,
    useBearer: !useGlobalKey,
    maxTokens: 350,
  });
  return { text, usedModel: params.model };
}

async function requestGeminiModel(params: {
  apiKey: string;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  disableThinking?: boolean;
}): Promise<string> {
  const { apiKey, model, systemPrompt, userPrompt, disableThinking = true } = params;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const generationConfig: Record<string, unknown> = {
    temperature: 0.75,
    maxOutputTokens: 450,
  };
  if (disableThinking) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  const res = await fetchWithTimeout(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: "user", parts: [{ text: userPrompt }] }],
      generationConfig,
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    error?: { message?: string };
    candidates?: Array<{ content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
  };

  if (!res.ok) {
    const message = data?.error?.message || `Gemini API error (${res.status})`;
    if (res.status === 400 && disableThinking && /thinking/i.test(message)) {
      return requestGeminiModel({ ...params, disableThinking: false });
    }
    throw new ProviderApiError(message, res.status);
  }

  const parts = data?.candidates?.[0]?.content?.parts || [];
  const rawText = parts
    .filter((p) => !p.thought)
    .map((p) => p.text || "")
    .join("")
    .trim();

  if (!rawText) throw new ProviderApiError("Gemini returned an empty response.", 502);
  return ensureCompleteSentence(rawText);
}

async function callGemini(apiKey: string, model: string, systemPrompt: string, userPrompt: string) {
  let primaryError: Error | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const text = await requestGeminiModel({ apiKey, model, systemPrompt, userPrompt });
      return { text, usedModel: model };
    } catch (err) {
      const apiErr = err instanceof ProviderApiError ? err : new ProviderApiError(String(err), 500);
      primaryError = apiErr;
      if (!isRetryableStatus(apiErr.status, apiErr.message)) throw apiErr;
      if (apiErr.status !== 404 && attempt === 0) {
        await delay(550);
        continue;
      }
      break;
    }
  }
  throw primaryError || new ProviderApiError("Gemini API is temporarily unavailable.", 502);
}

/**
 * Preserved Demo Preview generator from extension/background.js.
 * Only used when NO API key is configured (both user BYOK and server env keys are absent).
 */
export function buildSmartFallbackComment(context: CommentContextInput, toneId: ToneId): string {
  const raw = (context.postText || "").replace(/\s+/g, " ").trim();
  const sentences = raw
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 20);

  const anchorSentence = sentences[0] || raw.slice(0, 110);
  const words = anchorSentence
    .replace(/[^\w\s'-]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 4);
  const focusPhrase = words.slice(0, 5).join(" ") || "this approach";
  const firstName = context.author ? context.author.trim().split(/\s+/)[0] : "";
  const namePrefix = firstName && /^[A-Za-z]{2,20}$/.test(firstName) ? `${firstName}, ` : "";

  const variants: Record<ToneId, string> = {
    insightful: `${namePrefix}the point around "${focusPhrase}" highlights how small shifts in framing compound faster than pushing harder on the wrong metric. Did you notice that difference immediately or over a few iterations?`,
    question: `${namePrefix}what stood out to me was the angle on ${focusPhrase}. When you tested that in practice, what surprised you most compared to what you expected?`,
    supportive: `${namePrefix}appreciate how clearly you broke down ${focusPhrase} without glossing over the trade-offs. Practical notes like this save teams months of trial and error—what are you tackling next?`,
    contrarian: `${namePrefix}the case for ${focusPhrase} is strong, though it often flips once a team hits tighter speed or scale constraints. Have you seen cases where the opposite approach worked better?`,
    story: `${namePrefix}your note on ${focusPhrase} mirrors what we saw firsthand—things only clicked once we shortened feedback loops. Was there a specific turning point that pushed you toward this view?`,
    punchy: `The real unlock in ${focusPhrase} isn't knowing the playbook—it's sticking with it long enough for compounding to show up. What forced that clarity for you?`,
  };

  return variants[toneId] || variants.insightful;
}

export function resolveServerEnvApiKey(provider: AIProviderId): string {
  switch (provider) {
    case "groq":
      return process.env.GROQ_API_KEY || "";
    case "gemini":
      return process.env.GEMINI_API_KEY || "";
    case "openrouter":
      return process.env.OPENROUTER_API_KEY || "";
    case "cloudflare":
      return process.env.CLOUDFLARE_API_KEY || "";
    case "custom":
      return process.env.CUSTOM_AI_API_KEY || "";
  }
}

async function executeProviderPrompt(params: {
  credentials: ProviderCredentials;
  systemPrompt: string;
  userPrompt: string;
}): Promise<{ text: string; provider: string; model: string }> {
  const { credentials, systemPrompt, userPrompt } = params;
  const apiKey = credentials.apiKey.trim();
  const provider = credentials.provider || "groq";
  const model = credentials.model?.trim() || DEFAULT_MODELS[provider] || DEFAULT_MODELS.groq;

  if (provider === "gemini") {
    const res = await callGemini(apiKey, model, systemPrompt, userPrompt);
    return { text: res.text, provider, model: res.usedModel };
  }
  if (provider === "openrouter") {
    const res = await callOpenRouter(apiKey, model, systemPrompt, userPrompt);
    return { text: res.text, provider, model: res.usedModel };
  }
  if (provider === "cloudflare") {
    const res = await callCloudflare({
      accountId: (credentials.cloudflareAccountId || process.env.CLOUDFLARE_ACCOUNT_ID || "").trim(),
      email: (credentials.cloudflareEmail || process.env.CLOUDFLARE_EMAIL || "").trim(),
      apiKey,
      model,
      systemPrompt,
      userPrompt,
    });
    return { text: res.text, provider, model: res.usedModel };
  }
  if (provider === "custom") {
    const endpoint = (credentials.customEndpoint || process.env.CUSTOM_AI_ENDPOINT || "").trim();
    if (!endpoint) {
      throw new ProviderApiError("Custom Endpoint URL is required for the custom provider.", 400);
    }
    const text = await requestOpenAIChat({
      endpoint,
      apiKey,
      model,
      systemPrompt,
      userPrompt,
      maxTokens: 350,
    });
    return { text, provider, model };
  }

  const res = await callGroq(apiKey, model, systemPrompt, userPrompt);
  return { text: res.text, provider: "groq", model: res.usedModel };
}

export async function generateCommentWithProvider(params: {
  credentials: ProviderCredentials;
  context: CommentContextInput;
  toneId: ToneId;
  persona?: PersonaPromptInput | null;
}): Promise<GenerateCommentResult> {
  const { credentials, context, toneId, persona } = params;
  if (!credentials.apiKey.trim()) {
    return {
      comment: buildSmartFallbackComment(context, toneId),
      mode: "demo",
      provider: "demo",
      model: "demo-preview",
    };
  }

  const systemPrompt = buildSystemPrompt(persona, context.platform);
  const userPrompt = buildUserPrompt(context, toneId);
  const res = await executeProviderPrompt({ credentials, systemPrompt, userPrompt });
  return { comment: res.text, mode: "live", provider: res.provider, model: res.model };
}

export type InboxReplyTone = "professional" | "friendly" | "concise" | "follow_up" | "decline";

function buildSmartFallbackInboxReply(params: {
  incomingMessage: string;
  senderName?: string;
  tone: InboxReplyTone;
}): string {
  const firstName = params.senderName ? params.senderName.trim().split(/\s+/)[0] : "";
  const greeting = firstName ? `Hi ${firstName}, ` : "Hi, ";
  const snippet = params.incomingMessage.replace(/\s+/g, " ").trim().slice(0, 80);

  switch (params.tone) {
    case "friendly":
      return `${greeting}thanks so much for reaching out! Really appreciate your note${snippet ? ` about "${snippet}..."` : ""}. Happy to connect—what works best for you as a next step?`;
    case "concise":
      return `${greeting}thanks for your message. Sounds good—let me know your preferred time and we can take it from there.`;
    case "follow_up":
      return `${greeting}just circling back on your note—happy to share more details or jump on a quick call if that helps move things forward.`;
    case "decline":
      return `${greeting}thank you for reaching out and thinking of me. My schedule is full right now so I'll have to pass, but I appreciate the message and wish you the best with it.`;
    default:
      return `${greeting}thank you for the message. I'd be glad to explore this further—could you share a few more details on your timeline and goals?`;
  }
}

export async function generateInboxReplyWithProvider(params: {
  credentials: ProviderCredentials;
  platform: CommentContextInput["platform"];
  incomingMessage: string;
  senderName?: string;
  contextNotes?: string;
  tone: InboxReplyTone;
  persona?: PersonaPromptInput | null;
}): Promise<GenerateCommentResult> {
  const { credentials, platform, incomingMessage, senderName, contextNotes, tone, persona } = params;
  if (!credentials.apiKey.trim()) {
    return {
      comment: buildSmartFallbackInboxReply({ incomingMessage, senderName, tone }),
      mode: "demo",
      provider: "demo",
      model: "demo-preview",
    };
  }

  const personaSegments = [
    persona?.professionalBackground?.trim(),
    persona?.industry?.trim(),
    persona?.writingStyle?.trim(),
    persona?.customInstructions?.trim(),
  ].filter(Boolean);

  const systemPrompt = [
    `You are writing a direct inbox message reply on ${platform === "x" ? "X (Twitter)" : platform === "facebook" ? "Facebook" : "LinkedIn"}.`,
    personaSegments.length > 0
      ? `Adopt this sender voice: ${personaSegments.join(" | ")}.`
      : "Write as a clear, respectful, human professional.",
    "RULES: Keep the reply natural, direct, and ready to send (2–4 sentences max). No generic robotic filler, no hashtags, and no surrounding quotation marks.",
  ].join("\n");

  const userPrompt = [
    senderName ? `Sender: ${senderName}` : null,
    `Reply Tone: ${tone}`,
    contextNotes ? `Context / Goal: ${contextNotes}` : null,
    "",
    "--- INCOMING MESSAGE ---",
    incomingMessage.trim().slice(0, 2500),
    "",
    "Output ONLY the final ready-to-send reply.",
  ]
    .filter((l): l is string => l !== null)
    .join("\n");

  const res = await executeProviderPrompt({ credentials, systemPrompt, userPrompt });
  return { comment: res.text, mode: "live", provider: res.provider, model: res.model };
}
