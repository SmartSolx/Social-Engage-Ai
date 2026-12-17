/* global chrome */

const DEFAULT_SETTINGS = {
  saasUrl: "http://localhost:3000",
  saasToken: "",
  saasUser: null,
  saasUsage: null,
  deviceIdentifier: "",
  provider: "groq",
  apiKey: "",
  model: "",
  cloudflareAccountId: "",
  cloudflareEmail: "",
  customEndpoint: "",
  persona: "",
  enabledLinkedIn: true,
  enabledFacebook: true,
  enabledX: true,
};

const DEFAULT_MODELS = {
  groq: "llama-3.1-8b-instant",
  gemini: "gemini-2.5-flash",
  openrouter: "openrouter/free",
  cloudflare: "@cf/meta/llama-3.1-8b-instruct",
  custom: "llama-3.1-8b-instant",
};

const TONE_DIRECTIVES = {
  insightful:
    "Max 160-170 chars. Pick one specific point from the post and add a sharp, second-order takeaway from real-world experience. Conversational, peer-to-peer tone. No fluff, emojis, or hashtags.",
  question:
    "Max 160-170 chars. Reference one concrete detail from the post, then ask a short, direct question the author actually wants to answer. Sound like a curious peer, not an interviewer. No fluff.",
  supportive:
    "Max 160-170 chars. Validate one specific, hard-earned detail in the post without using generic praise like 'great post' or 'spot on.' Keep it grounded, human, and brief.",
  contrarian:
    "Max 160-170 chars. Briefly agree with the core premise, then introduce one realistic edge case or trade-off using 'though' or 'until.' End with a quick, non-defensive question.",
  story:
    "Max 160-170 chars. Connect one detail in the post to a quick, relatable pattern you've seen in the field. Keep it casual, first-person, and under two short sentences.",
  punchy:
    "Max 140 chars. Write one high-signal, memorable reaction to a specific point in the post. Natural human cadence, zero buzzwords, no emojis, clean punctuation.",
};

const modelCache = {
  gemini: { list: null, at: 0 },
  groq: { list: null, at: 0 },
  openrouter: { list: null, at: 0 },
};

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getSettings() {
  const stored = await chrome.storage.local.get(DEFAULT_SETTINGS);
  return { ...DEFAULT_SETTINGS, ...stored };
}

async function ensureDeviceIdentifier() {
  const s = await getSettings();
  if (s.deviceIdentifier) return s.deviceIdentifier;
  const id =
    typeof crypto?.randomUUID === "function"
      ? crypto.randomUUID()
      : `ext-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  await chrome.storage.local.set({ deviceIdentifier: id });
  return id;
}

function formatPersonaSummary(persona) {
  if (!persona) return "";
  return [
    persona.professionalBackground,
    persona.industry,
    persona.writingStyle,
    persona.customInstructions,
  ]
    .filter((v) => typeof v === "string" && v.trim())
    .join(" • ");
}

async function syncSaasAccount(overrideToken = null, overrideUrl = null) {
  const settings = await getSettings();
  const token = (overrideToken || settings.saasToken || "").trim();
  const baseUrl = (overrideUrl || settings.saasUrl || "http://localhost:3000").replace(/\/+$/, "");

  if (!token) {
    throw new Error("No SaaS account connected.");
  }

  const res = await fetchWithTimeout(`${baseUrl}/api/extension/sync`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    await chrome.storage.local.set({ saasToken: "", saasUser: null, saasUsage: null });
    throw new Error("Session expired or revoked. Please reconnect in the extension popup.");
  }
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `Sync failed (${res.status}).`);
  }

  await chrome.storage.local.set({
    saasUrl: baseUrl,
    saasToken: token,
    saasUser: data.user || null,
    saasUsage: data.usage || null,
    enabledLinkedIn: data.settings?.enabledLinkedIn !== false,
    enabledFacebook: data.settings?.enabledFacebook !== false,
    enabledX: data.settings?.enabledX !== false,
    persona: formatPersonaSummary(data.persona),
  });

  return data;
}

async function pollPairingCode(baseUrl, code) {
  for (let i = 0; i < 45; i++) {
    await delay(2000);
    try {
      const res = await fetchWithTimeout(
        `${baseUrl}/api/extension/pair?code=${encodeURIComponent(code)}`,
        { method: "GET" },
        8000
      );
      if (!res.ok) {
        if (res.status === 404 || res.status === 410) return;
        continue;
      }
      const data = await res.json().catch(() => ({}));
      if (data.status === "approved" && data.accessToken) {
        await syncSaasAccount(data.accessToken, baseUrl);
        return;
      }
    } catch {
      // Keep polling briefly on transient network errors
    }
  }
}

async function startSaasPairing(saasUrl) {
  const baseUrl = (saasUrl || "http://localhost:3000").replace(/\/+$/, "");
  const deviceIdentifier = await ensureDeviceIdentifier();
  const deviceName = "Chrome Extension";

  const res = await fetchWithTimeout(`${baseUrl}/api/extension/pair`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ deviceIdentifier, deviceName }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok || !data.code) {
    throw new Error(data.error || "Could not initiate pairing with SaaS backend.");
  }

  const connectUrl = `${baseUrl}/extension-connect?code=${encodeURIComponent(
    data.code
  )}&device=${encodeURIComponent(deviceIdentifier)}&name=${encodeURIComponent(deviceName)}`;

  await chrome.tabs.create({ url: connectUrl });
  // Poll in background while user approves in the opened tab
  pollPairingCode(baseUrl, data.code).catch(() => {});

  return { ok: true, code: data.code };
}

function formatPlatformName(platform) {
  if (platform === "facebook") return "Facebook";
  if (platform === "x") return "X (Twitter)";
  return "LinkedIn";
}

function buildSystemPrompt(settings, platform) {
  const platformName = formatPlatformName(platform);
  const personaLine = settings.persona?.trim()
    ? `Adopt the authentic voice of someone with this background/style: ${settings.persona.trim()}.`
    : "Write as a thoughtful, credible peer in the conversation.";

  return [
    `You are an expert social media engagement writer crafting comments on ${platformName}.`,
    personaLine,
    "",
    "STRICT QUALITY & COMPLETENESS RULES:",
    "1. Strict length & completeness: Follow the exact character limit in the Tone directive (max 160–170 chars, or max 140 chars for punchy). Always output complete, grammatically finished sentences ending with '.', '!', or '?'.",
    "2. Post-specific: Reference a concrete detail, example, or tension from the post so it could ONLY belong to this post.",
    "3. Peer-to-peer voice: Sound conversational, grounded, and natural—never stiff, salesy, or robotic.",
    "4. Zero AI clichés: NEVER use 'Great post', 'Thanks for sharing', 'Love this', 'Game-changer', 'In today\\'s fast-paced world', 'Resonates deeply', 'Spot on', or 'Couldn\\'t agree more'.",
    "5. Plain text only: No surrounding quotation marks, no hashtags, no markdown, and no emojis.",
  ].join("\n");
}

function buildUserPrompt(context, toneId) {
  const directive = TONE_DIRECTIVES[toneId] || TONE_DIRECTIVES.insightful;
  const parts = [
    `Platform: ${formatPlatformName(context.platform)}`,
    context.author ? `Post Author: ${context.author}` : null,
    `Tone (${toneId}): ${directive}`,
    "",
    "--- POST CONTENT ---",
    context.postText.slice(0, 2500),
  ];

  if (context.replyToText) {
    parts.push(
      "",
      "--- COMMENT BEING REPLIED TO ---",
      context.replyToAuthor ? `${context.replyToAuthor}: ${context.replyToText}` : context.replyToText
    );
  }

  parts.push(
    "",
    "Output ONLY the final complete comment text (no preamble, no quotes)."
  );

  return parts.filter((line) => line !== null).join("\n");
}

function cleanModelOutput(text) {
  return (text || "")
    .trim()
    .replace(/^["'“”]+|["'“”]+$/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function ensureCompleteSentence(text) {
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

function extractApiErrorMessage(data, status) {
  if (data?.error?.message) return data.error.message;
  if (Array.isArray(data?.errors) && data.errors[0]?.message) {
    return data.errors[0].message;
  }
  if (typeof data?.message === "string" && data.message) return data.message;
  return `API error (${status})`;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 15000) {
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    return await fetch(url, {
      ...options,
      ...(controller ? { signal: controller.signal } : {}),
    });
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new Error("Request timed out. The free model may be busy—please try again.");
    }
    throw err;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function isRetryableStatus(status, message = "") {
  if (status === 429 || status === 500 || status === 502 || status === 503 || status === 404) {
    return true;
  }
  return /(high demand|overloaded|unavailable|rate limit|quota|not found|does not exist|do not have access|no longer available|empty response|try again later)/i.test(
    message
  );
}

async function requestOpenAIChat({
  endpoint,
  apiKey,
  model,
  systemPrompt,
  userPrompt,
  extraHeaders = {},
  useBearer = true,
  maxTokens = 400,
  disableReasoning = false,
}) {
  const body = {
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

  const headers = {
    "Content-Type": "application/json",
    ...(useBearer ? { Authorization: `Bearer ${apiKey}` } : {}),
    ...extraHeaders,
  };

  const res = await fetchWithTimeout(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = extractApiErrorMessage(data, res.status);
    if (res.status === 400 && disableReasoning && /reasoning/i.test(message)) {
      return requestOpenAIChat({
        endpoint,
        apiKey,
        model,
        systemPrompt,
        userPrompt,
        extraHeaders,
        maxTokens,
        disableReasoning: false,
      });
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  const choice = data?.choices?.[0];
  const rawContent = choice?.message?.content;
  const content = typeof rawContent === "string" ? rawContent.trim() : "";

  if (!content) {
    const err = new Error("Provider returned an empty response.");
    err.status = 502;
    throw err;
  }

  return ensureCompleteSentence(content);
}

async function discoverGroqModels(apiKey, excludeModel) {
  const now = Date.now();
  if (modelCache.groq.list && now - modelCache.groq.at < 10 * 60 * 1000) {
    return modelCache.groq.list.filter((m) => m !== excludeModel);
  }

  try {
    const res = await fetchWithTimeout("https://api.groq.com/openai/v1/models", {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const models = (data?.data || [])
      .map((m) => m.id)
      .filter(
        (id) =>
          typeof id === "string" &&
          !/(whisper|tts|guard|safeguard|orpheus|playai|distil-whisper|allam)/i.test(id)
      );

    modelCache.groq = { list: models, at: now };
    return models.filter((m) => m !== excludeModel).slice(0, 4);
  } catch {
    return [];
  }
}

async function callGroq({ apiKey, model, systemPrompt, userPrompt }) {
  let primaryError = null;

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
      primaryError = err;
      if (!isRetryableStatus(err.status, err.message)) throw err;
      if (attempt === 0 && !/does not exist|not found|access/i.test(err.message)) {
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
      if (!isRetryableStatus(err.status, err.message)) throw err;
    }
  }

  throw primaryError || new Error("Groq request failed.");
}

async function discoverOpenRouterFreeModels(excludeModel) {
  const now = Date.now();
  if (modelCache.openrouter.list && now - modelCache.openrouter.at < 10 * 60 * 1000) {
    return modelCache.openrouter.list.filter((m) => m !== excludeModel);
  }

  try {
    const res = await fetchWithTimeout("https://openrouter.ai/api/v1/models");
    if (!res.ok) return [];
    const data = await res.json();
    const models = (data?.data || [])
      .filter(
        (m) =>
          typeof m.id === "string" &&
          (m.id.endsWith(":free") ||
            (m.pricing?.prompt === "0" && m.pricing?.completion === "0"))
      )
      .map((m) => m.id);

    modelCache.openrouter = { list: models, at: now };
    return models.filter((m) => m !== excludeModel).slice(0, 4);
  } catch {
    return [];
  }
}

async function callOpenRouter({ apiKey, model, systemPrompt, userPrompt }) {
  const extraHeaders = {
    "HTTP-Referer": "https://github.com/social-engage-ai",
    "X-Title": "Social Engage AI",
  };
  let primaryError = null;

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
    primaryError = err;
    if (!isRetryableStatus(err.status, err.message)) throw err;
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
      if (!isRetryableStatus(err.status, err.message)) throw err;
    }
  }

  throw primaryError || new Error("OpenRouter free models are currently busy. Please try again.");
}

async function callCloudflare({ accountId, email, apiKey, model, systemPrompt, userPrompt }) {
  if (!accountId) {
    throw new Error("Please enter your Cloudflare Account ID in the extension popup.");
  }
  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
    accountId
  )}/ai/v1/chat/completions`;

  const useGlobalKey = Boolean(email);
  const extraHeaders = useGlobalKey
    ? { "X-Auth-Email": email, "X-Auth-Key": apiKey }
    : {};

  return requestOpenAIChat({
    endpoint,
    apiKey,
    model,
    systemPrompt,
    userPrompt,
    extraHeaders,
    useBearer: !useGlobalKey,
    maxTokens: 350,
  });
}

async function requestGeminiModel({ apiKey, model, systemPrompt, userPrompt, disableThinking = true }) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const generationConfig = {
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

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = data?.error?.message || `Gemini API error (${res.status})`;
    if (res.status === 400 && disableThinking && /thinking/i.test(message)) {
      return requestGeminiModel({ apiKey, model, systemPrompt, userPrompt, disableThinking: false });
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  const candidate = data?.candidates?.[0];
  const parts = candidate?.content?.parts || [];
  const rawText = parts
    .filter((p) => !p.thought)
    .map((p) => p.text || "")
    .join("")
    .trim();

  if (!rawText) throw new Error("Gemini returned an empty response.");
  return ensureCompleteSentence(rawText);
}

async function callGemini({ apiKey, model, systemPrompt, userPrompt }) {
  let primaryError = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const text = await requestGeminiModel({ apiKey, model, systemPrompt, userPrompt });
      return { text, usedModel: model };
    } catch (err) {
      primaryError = err;
      if (!isRetryableStatus(err.status, err.message)) throw err;
      if (err.status !== 404 && attempt === 0) {
        await delay(550);
        continue;
      }
      break;
    }
  }

  throw primaryError || new Error("Gemini API is temporarily unavailable. Please try again.");
}

function buildSmartFallbackComment(context, toneId) {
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
  const firstName = context.author ? context.author.split(/\s+/)[0] : "";
  const namePrefix = firstName && /^[A-Za-z]{2,20}$/.test(firstName) ? `${firstName}, ` : "";

  const variants = {
    insightful: `${namePrefix}the point around "${focusPhrase}" highlights how small shifts in framing compound faster than pushing harder on the wrong metric. Did you notice that difference immediately or over a few iterations?`,
    question: `${namePrefix}what stood out to me was the angle on ${focusPhrase}. When you tested that in practice, what surprised you most compared to what you expected?`,
    supportive: `${namePrefix}appreciate how clearly you broke down ${focusPhrase} without glossing over the trade-offs. Practical notes like this save teams months of trial and error—what are you tackling next?`,
    contrarian: `${namePrefix}the case for ${focusPhrase} is strong, though it often flips once a team hits tighter speed or scale constraints. Have you seen cases where the opposite approach worked better?`,
    story: `${namePrefix}your note on ${focusPhrase} mirrors what we saw firsthand—things only clicked once we shortened feedback loops. Was there a specific turning point that pushed you toward this view?`,
    punchy: `The real unlock in ${focusPhrase} isn't knowing the playbook—it's sticking with it long enough for compounding to show up. What forced that clarity for you?`,
  };

  return variants[toneId] || variants.insightful;
}

async function handleGenerateComment({ context, toneId }) {
  if (!context || !context.postText || !context.postText.trim()) {
    throw new Error("Could not read text from this post. Try scrolling the post into view or expanding 'See more'.");
  }

  const settings = await getSettings();

  // 1. Cloud SaaS Mode (authenticated with short-lived extension token)
  if (settings.saasToken) {
    const baseUrl = (settings.saasUrl || "http://localhost:3000").replace(/\/+$/, "");
    const res = await fetchWithTimeout(`${baseUrl}/api/extension/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.saasToken}`,
      },
      body: JSON.stringify({
        platform: context.platform || "linkedin",
        tone: toneId || "insightful",
        postAuthor: context.author || "",
        postText: context.postText,
        replyToText: context.replyToText || "",
        replyToAuthor: context.replyToAuthor || "",
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      await chrome.storage.local.set({ saasToken: "", saasUser: null, saasUsage: null });
      throw new Error("Social Engage AI session expired. Please reconnect in the extension popup.");
    }
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Cloud generation failed (${res.status}).`);
    }

    if (data.usage) {
      await chrome.storage.local.set({ saasUsage: data.usage });
    }

    return {
      ok: true,
      comment: data.comment,
      mode: data.mode || "live",
      provider: data.provider || "saas",
      model: data.model || "",
      usage: data.usage || null,
    };
  }

  // 2. Local Standalone Mode (BYOK or Demo Preview)
  const apiKey = (settings.apiKey || "").trim();
  if (!apiKey) {
    return {
      ok: true,
      comment: buildSmartFallbackComment(context, toneId),
      mode: "demo",
      provider: "demo",
    };
  }

  const provider = settings.provider || "groq";
  const model = (settings.model || "").trim() || DEFAULT_MODELS[provider] || DEFAULT_MODELS.groq;
  const systemPrompt = buildSystemPrompt(settings, context.platform);
  const userPrompt = buildUserPrompt(context, toneId);

  let comment = "";
  let usedModel = model;

  if (provider === "gemini") {
    const res = await callGemini({ apiKey, model, systemPrompt, userPrompt });
    comment = res.text;
    usedModel = res.usedModel;
  } else if (provider === "openrouter") {
    const res = await callOpenRouter({ apiKey, model, systemPrompt, userPrompt });
    comment = res.text;
    usedModel = res.usedModel;
  } else if (provider === "cloudflare") {
    comment = await callCloudflare({
      accountId: (settings.cloudflareAccountId || "").trim(),
      email: (settings.cloudflareEmail || "").trim(),
      apiKey,
      model,
      systemPrompt,
      userPrompt,
    });
  } else if (provider === "custom") {
    const endpoint = (settings.customEndpoint || "").trim();
    if (!endpoint) {
      throw new Error("Please enter a Custom Endpoint URL in the extension popup.");
    }
    comment = await requestOpenAIChat({
      endpoint,
      apiKey,
      model,
      systemPrompt,
      userPrompt,
      maxTokens: 350,
    });
  } else {
    const res = await callGroq({ apiKey, model, systemPrompt, userPrompt });
    comment = res.text;
    usedModel = res.usedModel;
  }

  return {
    ok: true,
    comment,
    mode: "live",
    provider,
    model: usedModel,
  };
}

function buildSmartFallbackInboxReply(context, toneId) {
  const firstName = context.author ? context.author.trim().split(/\s+/)[0] : "";
  const greeting = firstName && /^[A-Za-z]{2,20}$/.test(firstName) ? `Hi ${firstName}, ` : "Hi, ";
  const variants = {
    friendly: `${greeting}thanks for reaching out! Really appreciate your note. Happy to connect—what works best for you as a next step?`,
    concise: `${greeting}thanks for your message. Sounds good—let me know your preferred time and we can take it from there.`,
    follow_up: `${greeting}just circling back on your note—happy to share more details or jump on a quick call if that helps move things forward.`,
    decline: `${greeting}thank you for reaching out. My schedule is full right now so I'll have to pass, but I appreciate the message!`,
    professional: `${greeting}thank you for the message. I'd be glad to explore this further—could you share a few more details on your timeline and goals?`,
  };
  return variants[toneId] || variants.professional;
}

async function handleGenerateInboxReply({ context, toneId }) {
  const incomingMessage = (context?.incomingMessage || context?.postText || "").trim();
  if (!incomingMessage) {
    throw new Error("Could not read message text from this inbox thread. Try scrolling into view.");
  }

  const settings = await getSettings();

  if (settings.saasToken) {
    const baseUrl = (settings.saasUrl || "http://localhost:3000").replace(/\/+$/, "");
    const res = await fetchWithTimeout(`${baseUrl}/api/extension/inbox-reply`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${settings.saasToken}`,
      },
      body: JSON.stringify({
        platform: context.platform || "linkedin",
        tone: toneId || "professional",
        senderName: context.author || "",
        incomingMessage,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      await chrome.storage.local.set({ saasToken: "", saasUser: null, saasUsage: null });
      throw new Error("Social Engage AI session expired. Please reconnect in the extension popup.");
    }
    if (!res.ok || !data.ok) {
      throw new Error(data.error || `Cloud reply generation failed (${res.status}).`);
    }

    if (data.usage) {
      await chrome.storage.local.set({ saasUsage: data.usage });
    }

    return {
      ok: true,
      comment: data.reply,
      mode: data.mode || "live",
      provider: data.provider || "saas",
      model: data.model || "",
      usage: data.usage || null,
    };
  }

  const apiKey = (settings.apiKey || "").trim();
  if (!apiKey) {
    return {
      ok: true,
      comment: buildSmartFallbackInboxReply(context, toneId),
      mode: "demo",
      provider: "demo",
    };
  }

  const provider = settings.provider || "groq";
  const model = (settings.model || "").trim() || DEFAULT_MODELS[provider] || DEFAULT_MODELS.groq;
  const systemPrompt = [
    `You are writing a direct inbox message reply on ${formatPlatformName(context.platform)}.`,
    settings.persona?.trim()
      ? `Adopt this sender voice: ${settings.persona.trim()}.`
      : "Write as a clear, respectful, human professional.",
    "RULES: Keep the reply natural, direct, and ready to send (2-4 sentences max). No generic robotic filler, no hashtags, and no surrounding quotation marks.",
  ].join("\n");

  const userPrompt = [
    context.author ? `Sender: ${context.author}` : null,
    `Reply Tone: ${toneId || "professional"}`,
    "",
    "--- INCOMING MESSAGE ---",
    incomingMessage.slice(0, 2500),
    "",
    "Output ONLY the final ready-to-send reply.",
  ]
    .filter((l) => l !== null)
    .join("\n");

  let comment = "";
  let usedModel = model;

  if (provider === "gemini") {
    const res = await callGemini({ apiKey, model, systemPrompt, userPrompt });
    comment = res.text;
    usedModel = res.usedModel;
  } else if (provider === "openrouter") {
    const res = await callOpenRouter({ apiKey, model, systemPrompt, userPrompt });
    comment = res.text;
    usedModel = res.usedModel;
  } else if (provider === "cloudflare") {
    comment = await callCloudflare({
      accountId: (settings.cloudflareAccountId || "").trim(),
      email: (settings.cloudflareEmail || "").trim(),
      apiKey,
      model,
      systemPrompt,
      userPrompt,
    });
  } else if (provider === "custom") {
    const endpoint = (settings.customEndpoint || "").trim();
    if (!endpoint) throw new Error("Please enter a Custom Endpoint URL in the extension popup.");
    comment = await requestOpenAIChat({ endpoint, apiKey, model, systemPrompt, userPrompt, maxTokens: 350 });
  } else {
    const res = await callGroq({ apiKey, model, systemPrompt, userPrompt });
    comment = res.text;
    usedModel = res.usedModel;
  }

  return { ok: true, comment, mode: "live", provider, model: usedModel };
}

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (!request || !request.action) return false;

  if (request.action === "GENERATE_COMMENT") {
    (async () => {
      try {
        const result = await handleGenerateComment(request);
        sendResponse(result);
      } catch (err) {
        sendResponse({ ok: false, error: err.message || "Generation failed." });
      }
    })();
    return true;
  }

  if (request.action === "GENERATE_INBOX_REPLY") {
    (async () => {
      try {
        const result = await handleGenerateInboxReply(request);
        sendResponse(result);
      } catch (err) {
        sendResponse({ ok: false, error: err.message || "Inbox reply generation failed." });
      }
    })();
    return true;
  }

  if (request.action === "GET_SETTINGS") {
    (async () => {
      try {
        const settings = await getSettings();
        sendResponse({ ok: true, settings });
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
    })();
    return true;
  }

  if (request.action === "START_SAAS_PAIRING") {
    (async () => {
      try {
        const result = await startSaasPairing(request.saasUrl);
        sendResponse(result);
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
    })();
    return true;
  }

  if (request.action === "CONNECT_WITH_TOKEN") {
    (async () => {
      try {
        const result = await syncSaasAccount(request.token, request.saasUrl);
        sendResponse({ ok: true, data: result });
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
    })();
    return true;
  }

  if (request.action === "SYNC_SAAS_ACCOUNT") {
    (async () => {
      try {
        const result = await syncSaasAccount();
        sendResponse({ ok: true, data: result });
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
    })();
    return true;
  }

  if (request.action === "DISCONNECT_SAAS") {
    (async () => {
      await chrome.storage.local.set({ saasToken: "", saasUser: null, saasUsage: null });
      sendResponse({ ok: true });
    })();
    return true;
  }

  if (request.action === "TEST_CONNECTION") {
    (async () => {
      try {
        const result = await handleGenerateComment({
          context: {
            platform: "linkedin",
            author: "Alex Rivera",
            postText:
              "We cut our onboarding steps from 7 down to 2 and activation jumped 34% in two weeks. Friction hides in places teams stop questioning.",
          },
          toneId: "insightful",
        });
        sendResponse(result);
      } catch (err) {
        sendResponse({ ok: false, error: err.message });
      }
    })();
    return true;
  }

  return false;
});
