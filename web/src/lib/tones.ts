export type ToneId =
  | "insightful"
  | "question"
  | "supportive"
  | "contrarian"
  | "story"
  | "punchy";

export type SocialPlatform = "linkedin" | "facebook" | "x";

export interface ToneDefinition {
  id: ToneId;
  label: string;
  displayLabel: string;
  hint: string;
  emoji: string;
  maxChars: number;
  promptDirective: string;
}

/**
 * Preserved 1:1 from the existing Chrome Extension (src/shared/tones.js & background.js).
 * Do not rename or remove tone IDs.
 */
export const TONES: ToneDefinition[] = [
  {
    id: "insightful",
    label: "Insightful",
    displayLabel: "Insightful",
    hint: "Sharp takeaway or second-order angle",
    emoji: "💡",
    maxChars: 170,
    promptDirective:
      "Max 160-170 chars. Pick one specific point from the post and add a sharp, second-order takeaway from real-world experience. Conversational, peer-to-peer tone. No fluff, emojis, or hashtags.",
  },
  {
    id: "question",
    label: "Question",
    displayLabel: "Question",
    hint: "Specific curiosity that invites a reply",
    emoji: "❓",
    maxChars: 170,
    promptDirective:
      "Max 160-170 chars. Reference one concrete detail from the post, then ask a short, direct question the author actually wants to answer. Sound like a curious peer, not an interviewer. No fluff.",
  },
  {
    id: "supportive",
    label: "Supportive",
    displayLabel: "Supportive",
    hint: "Warm validation tied to a real detail",
    emoji: "🙌",
    maxChars: 170,
    promptDirective:
      "Max 160-170 chars. Validate one specific, hard-earned detail in the post without using generic praise like 'great post' or 'spot on.' Keep it grounded, human, and brief.",
  },
  {
    id: "contrarian",
    label: "Contrarian",
    displayLabel: "Contrarian",
    hint: "Respectful nuance or edge-case challenge",
    emoji: "⚖️",
    maxChars: 170,
    promptDirective:
      "Max 160-170 chars. Briefly agree with the core premise, then introduce one realistic edge case or trade-off using 'though' or 'until.' End with a quick, non-defensive question.",
  },
  {
    id: "story",
    label: "Relatable",
    displayLabel: "Story / Relatable",
    hint: "Connects to a real-world pattern",
    emoji: "🔗",
    maxChars: 170,
    promptDirective:
      "Max 160-170 chars. Connect one detail in the post to a quick, relatable pattern you've seen in the field. Keep it casual, first-person, and under two short sentences.",
  },
  {
    id: "punchy",
    label: "Punchy",
    displayLabel: "Punchy",
    hint: "Short, witty, memorable 1–2 liner",
    emoji: "⚡",
    maxChars: 140,
    promptDirective:
      "Max 140 chars. Write one high-signal, memorable reaction to a specific point in the post. Natural human cadence, zero buzzwords, no emojis, clean punctuation.",
  },
];

export function getToneById(toneId: string): ToneDefinition {
  return TONES.find((t) => t.id === toneId) || TONES[0];
}

export function formatPlatformName(platform: SocialPlatform): string {
  if (platform === "facebook") return "Facebook";
  if (platform === "x") return "X (Twitter)";
  return "LinkedIn";
}

export interface PersonaPromptInput {
  professionalBackground?: string;
  industry?: string;
  writingStyle?: string;
  audience?: string;
  brandPositioning?: string;
  customInstructions?: string;
}

export function buildSystemPrompt(
  persona: PersonaPromptInput | null | undefined,
  platform: SocialPlatform
): string {
  const platformName = formatPlatformName(platform);

  const personaSegments: string[] = [];
  if (persona?.professionalBackground?.trim()) {
    personaSegments.push(`Background: ${persona.professionalBackground.trim()}`);
  }
  if (persona?.industry?.trim()) {
    personaSegments.push(`Industry/Niche: ${persona.industry.trim()}`);
  }
  if (persona?.writingStyle?.trim()) {
    personaSegments.push(`Style: ${persona.writingStyle.trim()}`);
  }
  if (persona?.audience?.trim()) {
    personaSegments.push(`Target Audience: ${persona.audience.trim()}`);
  }
  if (persona?.brandPositioning?.trim()) {
    personaSegments.push(`Positioning: ${persona.brandPositioning.trim()}`);
  }
  if (persona?.customInstructions?.trim()) {
    personaSegments.push(`Custom Instructions: ${persona.customInstructions.trim()}`);
  }

  const personaLine =
    personaSegments.length > 0
      ? `Adopt the authentic voice of someone with this persona:\n- ${personaSegments.join("\n- ")}`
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
    "6. Never invent fake personal experiences or statistics not supported by the prompt.",
  ].join("\n");
}

export interface CommentContextInput {
  platform: SocialPlatform;
  postText: string;
  author?: string;
  replyToText?: string;
  replyToAuthor?: string;
}

export function buildUserPrompt(context: CommentContextInput, toneId: ToneId): string {
  const tone = getToneById(toneId);
  const parts: Array<string | null> = [
    `Platform: ${formatPlatformName(context.platform)}`,
    context.author ? `Post Author: ${context.author.trim()}` : null,
    `Tone (${tone.id}): ${tone.promptDirective}`,
    "",
    "--- POST CONTENT ---",
    context.postText.trim().slice(0, 2500),
  ];

  if (context.replyToText?.trim()) {
    parts.push(
      "",
      "--- COMMENT BEING REPLIED TO ---",
      context.replyToAuthor?.trim()
        ? `${context.replyToAuthor.trim()}: ${context.replyToText.trim().slice(0, 800)}`
        : context.replyToText.trim().slice(0, 800)
    );
  }

  parts.push(
    "",
    "Output ONLY the final complete comment text (no preamble, no quotes)."
  );

  return parts.filter((line): line is string => line !== null).join("\n");
}
