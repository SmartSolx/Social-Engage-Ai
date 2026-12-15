import Link from "next/link";
import { Check, Puzzle, Cpu, Lock, MessageSquarePlus, Sparkles, UserCog } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Badge, Card } from "@/components/ui/primitives";
import { TONES } from "@/lib/tones";

const FEATURE_BLOCKS = [
  {
    icon: MessageSquarePlus,
    title: "AI Comment Studio",
    desc: "Paste any LinkedIn, Facebook, or X post, optionally add the comment you are replying to, and generate tailored comments with edit, copy, save, and regenerate controls.",
  },
  {
    icon: UserCog,
    title: "Writing Persona Engine",
    desc: "Define your professional background, industry, writing style, audience, brand positioning, and custom instructions. Synced across web and extension.",
  },
  {
    icon: Puzzle,
    title: "Manifest V3 Chrome Extension",
    desc: "Detects comment boxes inline on LinkedIn, Facebook, and X, extracts post & author context, and inserts your reviewed reply with one click.",
  },
  {
    icon: Cpu,
    title: "5 Supported AI Providers",
    desc: "Route requests through Groq, Google Gemini, OpenRouter, Cloudflare Workers AI, or a custom OpenAI-compatible endpoint with automatic fallback support.",
  },
  {
    icon: Lock,
    title: "Server-Side Security & Quotas",
    desc: "API keys are encrypted at rest on the server. Extension devices authenticate with revocable, short-lived tokens and share centralized monthly usage limits.",
  },
  {
    icon: Sparkles,
    title: "Zero-Cliché Prompting",
    desc: "Strict prompt rules prevent generic filler ('Great post!', 'Spot on!') and keep replies concise, post-specific, and natural.",
  },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050814]">
      <Navbar />
      <main className="flex-1 py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <Badge variant="cyan">Features</Badge>
            <h1 className="text-4xl font-bold text-white sm:text-5xl">
              Everything You Need for High-Signal Engagement
            </h1>
            <p className="text-slate-400 text-lg">
              Built for professionals, creators, and teams who want authentic conversations instead
              of generic automation.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {FEATURE_BLOCKS.map((item) => {
              const Icon = item.icon;
              return (
                <Card key={item.title} hover>
                  <div className="h-10 w-10 rounded-xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-300 mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h2 className="text-lg font-semibold text-white">{item.title}</h2>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.desc}</p>
                </Card>
              );
            })}
          </div>

          <div className="glass-card rounded-3xl p-8 sm:p-10">
            <h2 className="text-2xl font-bold text-white mb-6">All 6 Preserved Writing Tones</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TONES.map((t) => (
                <div key={t.id} className="rounded-xl border border-white/10 bg-[#060916]/80 p-4">
                  <div className="flex items-center gap-2 font-semibold text-white text-sm">
                    <span>{t.emoji}</span>
                    <span>{t.displayLabel}</span>
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">{t.hint}</p>
                  <p className="mt-2 flex items-center gap-1 text-[11px] text-cyan-400">
                    <Check className="h-3 w-3" /> Max {t.maxChars} characters
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-8">
              <Link
                href="/signup"
                className="inline-flex items-center rounded-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-violet-500 px-6 py-3 text-sm font-semibold text-white hover:brightness-110"
              >
                Create Free Account
              </Link>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
