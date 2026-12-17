"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Check, Copy, Mail, MessageSquarePlus, RefreshCw, Sparkles } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { TONES, type SocialPlatform, type ToneId } from "@/lib/tones";
import type { AIGeneration, UsageSummary } from "@/lib/db/types";

type StudioMode = "comment" | "inbox";
type InboxTone = "professional" | "friendly" | "concise" | "follow_up" | "decline";

const INBOX_TONES: Array<{ id: InboxTone; label: string; hint: string }> = [
  { id: "professional", label: "Professional", hint: "Clear, polished business reply" },
  { id: "friendly", label: "Friendly", hint: "Warm and approachable" },
  { id: "concise", label: "Concise", hint: "Short, direct 1–2 liner" },
  { id: "follow_up", label: "Follow-Up", hint: "Move the conversation forward" },
  { id: "decline", label: "Polite Decline", hint: "Graciously pass on an offer" },
];

export default function AICommentStudioPage() {
  const [studioMode, setStudioMode] = useState<StudioMode>("comment");
  const [platform, setPlatform] = useState<SocialPlatform>("linkedin");

  // Comment Studio inputs
  const [tone, setTone] = useState<ToneId>("insightful");
  const [postAuthor, setPostAuthor] = useState("");
  const [postText, setPostText] = useState("");
  const [replyToText, setReplyToText] = useState("");

  // Inbox Reply inputs
  const [inboxTone, setInboxTone] = useState<InboxTone>("professional");
  const [senderName, setSenderName] = useState("");
  const [incomingMessage, setIncomingMessage] = useState("");
  const [contextNotes, setContextNotes] = useState("");

  const [generatedOutput, setGeneratedOutput] = useState("");
  const [generationMeta, setGenerationMeta] = useState<{
    mode: string;
    provider: string;
    model: string;
  } | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [usage, setUsage] = useState<UsageSummary | null>(null);
  const [history, setHistory] = useState<AIGeneration[]>([]);
  const [personaName, setPersonaName] = useState("Default Professional Voice");

  async function loadInitial() {
    const [usageRes, genRes, personaRes] = await Promise.all([
      fetch("/api/usage"),
      fetch("/api/generations"),
      fetch("/api/persona"),
    ]);
    if (usageRes.ok) {
      const u = await usageRes.json();
      if (u.ok) setUsage(u.summary);
    }
    if (genRes.ok) {
      const g = await genRes.json();
      if (g.ok) setHistory(g.generations || []);
    }
    if (personaRes.ok) {
      const p = await personaRes.json();
      if (p.ok && p.persona) {
        setPersonaName(p.persona.personaName || "Default Professional Voice");
        if (p.persona.preferredTone) setTone(p.persona.preferredTone);
      }
    }
  }

  useEffect(() => {
    loadInitial();
  }, []);

  async function handleGenerateComment(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!postText.trim()) {
      setError("Please paste the social media post content first.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform,
          tone,
          postAuthor,
          postText,
          replyToText,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to generate comment.");
        if (data.usage) setUsage(data.usage);
        return;
      }

      setGeneratedOutput(data.comment);
      setGenerationMeta({
        mode: data.mode,
        provider: data.provider,
        model: data.model,
      });
      if (data.usage) setUsage(data.usage);
      if (data.generation) {
        setHistory((prev) => [data.generation, ...prev.slice(0, 19)]);
      }
    } catch {
      setError("Network error while contacting AI backend.");
    } finally {
      setLoading(false);
    }
  }

  async function handleGenerateInboxReply(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!incomingMessage.trim()) {
      setError("Please paste the incoming direct/inbox message first.");
      return;
    }

    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/ai/inbox-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform,
          tone: inboxTone,
          senderName,
          incomingMessage,
          contextNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Failed to generate inbox reply.");
        if (data.usage) setUsage(data.usage);
        return;
      }

      setGeneratedOutput(data.reply);
      setGenerationMeta({
        mode: data.mode,
        provider: data.provider,
        model: data.model,
      });
      if (data.usage) setUsage(data.usage);
      if (data.generation) {
        setHistory((prev) => [data.generation, ...prev.slice(0, 19)]);
      }
    } catch {
      setError("Network error while contacting AI backend.");
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!generatedOutput.trim()) return;
    await navigator.clipboard.writeText(generatedOutput.trim());
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  async function handleToggleSave(genId: string, currentSaved: boolean) {
    const res = await fetch(`/api/generations/${genId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isSaved: !currentSaved }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.ok) {
        setHistory((prev) =>
          prev.map((g) => (g.id === genId ? { ...g, isSaved: !currentSaved } : g))
        );
      }
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Engagement Studio</h1>
          <p className="text-sm text-slate-400 mt-1">
            Generate comments or inbox message replies using your{" "}
            <Link href="/dashboard/persona" className="text-cyan-400 hover:underline">
              {personaName}
            </Link>{" "}
            persona.
          </p>
        </div>

        {usage && (
          <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#070b1a]/80 px-4 py-2 text-xs">
            <span className="text-slate-400">Remaining Quota:</span>
            <span className="font-mono font-semibold text-cyan-400">
              {usage.remaining} / {usage.limit}
            </span>
          </div>
        )}
      </div>

      {/* Mode Switcher Tabs */}
      <div className="inline-flex rounded-2xl border border-white/10 bg-[#070b1a]/80 p-1 gap-1">
        <button
          type="button"
          onClick={() => {
            setStudioMode("comment");
            setError("");
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
            studioMode === "comment"
              ? "bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 text-cyan-300 border border-cyan-500/35"
              : "text-slate-400 hover:text-white border border-transparent"
          }`}
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          Comment Generator
        </button>
        <button
          type="button"
          onClick={() => {
            setStudioMode("inbox");
            setError("");
          }}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer ${
            studioMode === "inbox"
              ? "bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 text-cyan-300 border border-cyan-500/35"
              : "text-slate-400 hover:text-white border border-transparent"
          }`}
        >
          <Mail className="h-3.5 w-3.5" />
          Inbox Message Reply
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Input Form */}
        <Card className="lg:col-span-7 space-y-5">
          {studioMode === "comment" ? (
            <form onSubmit={handleGenerateComment} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Platform
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "linkedin", label: "LinkedIn" },
                        { id: "facebook", label: "Facebook" },
                        { id: "x", label: "X" },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPlatform(p.id)}
                        className={`rounded-xl border py-2 text-xs font-semibold transition-all cursor-pointer ${
                          platform === p.id
                            ? "border-cyan-400 bg-cyan-500/15 text-cyan-300"
                            : "border-white/10 bg-[#060916] text-slate-400 hover:text-white"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="studio-author" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Post Author (optional)
                  </label>
                  <input
                    id="studio-author"
                    type="text"
                    value={postAuthor}
                    onChange={(e) => setPostAuthor(e.target.value)}
                    placeholder="e.g., Alex Rivera"
                    className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="studio-post" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Post Content
                </label>
                <textarea
                  id="studio-post"
                  rows={5}
                  required
                  value={postText}
                  onChange={(e) => setPostText(e.target.value)}
                  placeholder="Paste the LinkedIn, Facebook, or X post you want to comment on..."
                  className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="studio-reply-to" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Replying to Specific Comment (optional)
                </label>
                <input
                  id="studio-reply-to"
                  type="text"
                  value={replyToText}
                  onChange={(e) => setReplyToText(e.target.value)}
                  placeholder="Paste a comment if you are replying inside a sub-thread..."
                  className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-300 mb-2">
                  Writing Tone
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {TONES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTone(t.id)}
                      className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        tone === t.id
                          ? "border-indigo-400 bg-indigo-500/15"
                          : "border-white/10 bg-[#060916] hover:border-white/25"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                        <span>{t.emoji}</span>
                        <span>{t.displayLabel}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400 line-clamp-1">{t.hint}</p>
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300"
                >
                  {error}
                </div>
              )}

              <Button type="submit" disabled={loading} className="w-full">
                <Sparkles className="h-4 w-4" />
                {loading ? "Generating Comment..." : "Generate AI Comment"}
              </Button>
            </form>
          ) : (
            <form onSubmit={handleGenerateInboxReply} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    Platform
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        { id: "linkedin", label: "LinkedIn" },
                        { id: "facebook", label: "Facebook" },
                        { id: "x", label: "X" },
                      ] as const
                    ).map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setPlatform(p.id)}
                        className={`rounded-xl border py-2 text-xs font-semibold transition-all cursor-pointer ${
                          platform === p.id
                            ? "border-cyan-400 bg-cyan-500/15 text-cyan-300"
                            : "border-white/10 bg-[#060916] text-slate-400 hover:text-white"
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="inbox-sender" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Sender Name (optional)
                  </label>
                  <input
                    id="inbox-sender"
                    type="text"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="e.g., Sarah Chen"
                    className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="inbox-msg" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Incoming Direct / Inbox Message
                </label>
                <textarea
                  id="inbox-msg"
                  rows={5}
                  required
                  value={incomingMessage}
                  onChange={(e) => setIncomingMessage(e.target.value)}
                  placeholder="Paste the DM or inbox message you received..."
                  className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="inbox-ctx" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Context or Goal (optional)
                </label>
                <input
                  id="inbox-ctx"
                  type="text"
                  value={contextNotes}
                  onChange={(e) => setContextNotes(e.target.value)}
                  placeholder="e.g., Book a 15-min intro call next week, or decline politely"
                  className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-300 mb-2">
                  Reply Tone
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {INBOX_TONES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setInboxTone(t.id)}
                      className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                        inboxTone === t.id
                          ? "border-indigo-400 bg-indigo-500/15"
                          : "border-white/10 bg-[#060916] hover:border-white/25"
                      }`}
                    >
                      <div className="text-xs font-semibold text-white">{t.label}</div>
                      <p className="mt-1 text-[11px] text-slate-400 line-clamp-1">{t.hint}</p>
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300"
                >
                  {error}
                </div>
              )}

              <Button type="submit" disabled={loading} className="w-full">
                <Mail className="h-4 w-4" />
                {loading ? "Generating Reply..." : "Generate Inbox Reply"}
              </Button>
            </form>
          )}
        </Card>

        {/* Output Card */}
        <Card className="lg:col-span-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                {studioMode === "comment" ? "Generated Comment" : "Generated Inbox Reply"}
              </h2>
              {generationMeta && (
                <Badge variant={generationMeta.mode === "live" ? "emerald" : "amber"}>
                  {generationMeta.mode === "live"
                    ? `${generationMeta.provider} • ${generationMeta.model}`
                    : "Demo Preview (No API Key)"}
                </Badge>
              )}
            </div>

            {generationMeta?.mode === "demo" && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                Running in Demo Preview mode because no AI provider API key is configured. Add a
                free Groq or Gemini key in{" "}
                <Link href="/dashboard/settings" className="underline font-medium">
                  Settings
                </Link>{" "}
                for live AI generation.
              </div>
            )}

            <textarea
              rows={7}
              value={generatedOutput}
              onChange={(e) => setGeneratedOutput(e.target.value)}
              placeholder={
                studioMode === "comment"
                  ? "Your generated comment will appear here. You can edit it freely before copying."
                  : "Your generated inbox reply will appear here, ready to copy and send."
              }
              className="w-full rounded-xl border border-white/10 bg-[#060916] p-3.5 text-sm text-slate-100 leading-relaxed placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
            />
            <div className="flex justify-between text-[11px] text-slate-500">
              <span>Editable before copying</span>
              <span>{generatedOutput.length} chars</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={!generatedOutput || loading}
              onClick={() =>
                studioMode === "comment"
                  ? handleGenerateComment()
                  : handleGenerateInboxReply()
              }
              className="flex-1"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Regenerate
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={!generatedOutput}
              onClick={handleCopy}
              className="flex-1"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied!" : "Copy"}
            </Button>
          </div>
        </Card>
      </div>

      {/* Recent Generations */}
      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-white">Recent Generations</h2>
        {history.length === 0 ? (
          <p className="text-sm text-slate-400">Your generated comments and replies will be saved here.</p>
        ) : (
          <div className="space-y-3">
            {history.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-white/10 bg-[#060916] p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant="indigo">{item.platform}</Badge>
                    <Badge variant="cyan">
                      {item.inputContent.startsWith("[INBOX]") ? "inbox reply" : item.tone}
                    </Badge>
                    <span className="text-slate-500">{item.provider}</span>
                    <span className="text-slate-500">• {item.source}</span>
                  </div>
                  <p className="text-sm text-slate-200">{item.generatedContent}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggleSave(item.id, item.isSaved)}
                  className={`shrink-0 inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    item.isSaved
                      ? "border-amber-400/40 bg-amber-500/15 text-amber-300"
                      : "border-white/10 text-slate-400 hover:text-white"
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {item.isSaved ? "Saved" : "Save"}
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
