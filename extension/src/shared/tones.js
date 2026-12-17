(() => {
  const root = (window.SocialEngage = window.SocialEngage || {});

  root.TONES = [
    {
      id: "insightful",
      label: "Insightful",
      hint: "Sharp takeaway or second-order angle",
      emoji: "💡",
      promptDirective:
        "Max 160-170 chars. Pick one specific point from the post and add a sharp, second-order takeaway from real-world experience. Conversational, peer-to-peer tone. No fluff, emojis, or hashtags.",
    },
    {
      id: "question",
      label: "Question",
      hint: "Specific curiosity that invites a reply",
      emoji: "❓",
      promptDirective:
        "Max 160-170 chars. Reference one concrete detail from the post, then ask a short, direct question the author actually wants to answer. Sound like a curious peer, not an interviewer. No fluff.",
    },
    {
      id: "supportive",
      label: "Supportive",
      hint: "Warm validation tied to a real detail",
      emoji: "🙌",
      promptDirective:
        "Max 160-170 chars. Validate one specific, hard-earned detail in the post without using generic praise like 'great post' or 'spot on.' Keep it grounded, human, and brief.",
    },
    {
      id: "contrarian",
      label: "Contrarian",
      hint: "Respectful nuance or edge-case challenge",
      emoji: "⚖️",
      promptDirective:
        "Max 160-170 chars. Briefly agree with the core premise, then introduce one realistic edge case or trade-off using 'though' or 'until.' End with a quick, non-defensive question.",
    },
    {
      id: "story",
      label: "Relatable",
      hint: "Connects to a real-world pattern",
      emoji: "🔗",
      promptDirective:
        "Max 160-170 chars. Connect one detail in the post to a quick, relatable pattern you've seen in the field. Keep it casual, first-person, and under two short sentences.",
    },
    {
      id: "punchy",
      label: "Punchy",
      hint: "Short, witty, memorable 1–2 liner",
      emoji: "⚡",
      promptDirective:
        "Max 140 chars. Write one high-signal, memorable reaction to a specific point in the post. Natural human cadence, zero buzzwords, no emojis, clean punctuation.",
    },
  ];

  root.getToneById = function getToneById(toneId) {
    return root.TONES.find((t) => t.id === toneId) || root.TONES[0];
  };

  root.INBOX_TONES = [
    {
      id: "professional",
      label: "Professional",
      hint: "Clear, polished business reply",
      emoji: "💼",
    },
    {
      id: "friendly",
      label: "Friendly",
      hint: "Warm and approachable",
      emoji: "👋",
    },
    {
      id: "concise",
      label: "Concise",
      hint: "Short, direct 1–2 liner",
      emoji: "⚡",
    },
    {
      id: "follow_up",
      label: "Follow-Up",
      hint: "Move the conversation forward",
      emoji: "📌",
    },
    {
      id: "decline",
      label: "Polite Decline",
      hint: "Graciously pass on an offer",
      emoji: "🙏",
    },
  ];
})();
