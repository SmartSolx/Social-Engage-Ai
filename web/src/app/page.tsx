import Link from "next/link";
import {
  ArrowRight,
  Check,
  Download,
  Puzzle,
  Layers,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Zap,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Badge, Card } from "@/components/ui/primitives";
import { TONES } from "@/lib/tones";
import { DEFAULT_PLANS } from "@/lib/db/store";

const FAQS = [
  {
    q: "How does the Chrome Extension work with the web dashboard?",
    a: "You create one Social Engage AI account on the web, configure your Writing Persona and AI provider, and connect the Manifest V3 Chrome Extension. Both the web AI Comment Studio and the extension share the same persona, platform settings, and monthly usage allowance.",
  },
  {
    q: "Which social media platforms are supported?",
    a: "Social Engage AI supports LinkedIn, Facebook, and X (Twitter). You can enable or disable each platform individually from either the web dashboard or the extension popup.",
  },
  {
    q: "Which AI providers can I use?",
    a: "You can connect Groq, Google Gemini (AI Studio), OpenRouter, Cloudflare Workers AI, or any custom OpenAI-compatible endpoint. API keys are encrypted on the server and never exposed in client code.",
  },
  {
    q: "Can I edit generated comments before posting?",
    a: "Yes. Every generated comment is editable in both the AI Comment Studio and the in-page extension popover before you copy or insert it. Social Engage AI never auto-posts without your review.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050814]">
      <Navbar />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden hero-glow pt-16 pb-20 sm:pt-24 sm:pb-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-6 space-y-6">
                <Badge variant="cyan">
                  <Sparkles className="h-3.5 w-3.5" />
                  AI Social Media Engagement SaaS
                </Badge>

                <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.4rem] leading-[1.08]">
                  Turn Every Social Interaction Into an{" "}
                  <span className="text-gradient">Opportunity.</span>
                </h1>

                <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                  Create smarter, more relevant social media comments with AI. Build meaningful
                  conversations and grow your professional presence across LinkedIn, Facebook, and X.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <Link
                    href="/signup"
                    className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-slate-950 shadow-xl shadow-cyan-500/15 hover:bg-cyan-50 transition-all"
                  >
                    Start Free
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    href="/features"
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-medium text-slate-200 hover:border-cyan-400/50 hover:bg-white/10 transition-all"
                  >
                    Explore Features
                  </Link>
                  <a
                    href="/downloads/social-engage-ai-extension.zip"
                    download="social-engage-ai-extension.zip"
                    className="inline-flex items-center gap-2 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-5 py-3 text-sm font-medium text-cyan-200 hover:bg-cyan-500/20 transition-all"
                  >
                    <Download className="h-4 w-4 text-cyan-400" />
                    Download Extension
                  </a>
                </div>

                <div className="pt-4 flex flex-wrap items-center gap-6 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-cyan-400" />
                    Human-in-the-loop review
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Puzzle className="h-4 w-4 text-indigo-400" />
                    Chrome MV3 Extension Sync
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Zap className="h-4 w-4 text-violet-400" />
                    6 Distinct Writing Tones
                  </span>
                </div>
              </div>

              {/* Workflow Preview inspired by Hybrid Premium SaaS reference */}
              <div className="lg:col-span-6">
                <div className="relative mx-auto max-w-lg">
                  <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-cyan-500/15 via-indigo-500/15 to-violet-500/20 blur-2xl" />
                  <div className="relative space-y-4">
                    <div className="glass-card rounded-2xl p-4 border-cyan-400/30">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                            <MessageSquareText className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-white">1. Post Context Detected</p>
                            <p className="text-xs text-slate-400">LinkedIn, Facebook, or X post &amp; author</p>
                          </div>
                        </div>
                        <Badge variant="cyan">Live DOM</Badge>
                      </div>
                    </div>

                    <div className="ml-6 glass-card rounded-2xl p-4 border-indigo-400/30">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                            <UserCheck className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-white">2. Writing Persona + Tone</p>
                            <p className="text-xs text-slate-400">Insightful, Question, Supportive, Contrarian, Story, Punchy</p>
                          </div>
                        </div>
                        <Badge variant="indigo">Synced</Badge>
                      </div>
                    </div>

                    <div className="glass-card rounded-2xl p-4 border-violet-400/30">
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300 border border-violet-500/30">
                            <Sparkles className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-white">3. Contextual Comment Draft</p>
                            <p className="text-xs text-slate-400">Zero clichés, post-specific, ready to edit or insert</p>
                          </div>
                        </div>
                        <Badge variant="emerald">Ready</Badge>
                      </div>
                      <p className="rounded-xl bg-[#060916]/80 border border-white/10 p-3 text-xs text-slate-300 leading-relaxed">
                        &ldquo;Cutting onboarding from 7 steps to 2 usually exposes which fields were only there for internal reporting. Did activation jump most on mobile or desktop?&rdquo;
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SUPPORTED PLATFORMS BAR */}
        <section className="border-y border-white/10 bg-[#070b19]/80 py-8">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 mb-6">
              Built for the platforms where professional conversations happen
            </p>
            <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto text-center">
              <div className="rounded-xl border border-white/10 bg-white/[0.02] py-3 px-4">
                <span className="text-sm font-semibold text-slate-200">LinkedIn</span>
                <p className="text-[11px] text-slate-500 mt-0.5">Feed &amp; Post Comments</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.02] py-3 px-4">
                <span className="text-sm font-semibold text-slate-200">Facebook</span>
                <p className="text-[11px] text-slate-500 mt-0.5">Posts &amp; Group Threads</p>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.02] py-3 px-4">
                <span className="text-sm font-semibold text-slate-200">X (Twitter)</span>
                <p className="text-[11px] text-slate-500 mt-0.5">Replies &amp; Conversations</p>
              </div>
            </div>
          </div>
        </section>

        {/* CORE FEATURE HIGHLIGHTS */}
        <section className="py-20">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14">
              <Badge variant="indigo">Core Platform</Badge>
              <h2 className="mt-3 text-3xl font-bold text-white sm:text-4xl">
                One Account Across Web &amp; Extension
              </h2>
              <p className="mt-3 text-slate-400">
                Draft replies in the AI Comment Studio or inject them directly inside LinkedIn,
                Facebook, and X comment boxes with your synced Writing Persona.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <Card hover>
                <div className="h-10 w-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-300 mb-4">
                  <Sparkles className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-white">AI Comment Studio</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  Paste any post, optionally include a comment you&apos;re replying to, select a tone,
                  and generate concise, human-sounding replies backed by real AI providers.
                </p>
                <Link
                  href="/features"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
                >
                  Learn more <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Card>

              <Card hover>
                <div className="h-10 w-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-300 mb-4">
                  <UserCheck className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-white">Custom Writing Persona</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  Define your background, industry, audience, and style rules once. Every comment
                  generated on the web or extension adapts to your voice.
                </p>
                <Link
                  href="/how-it-works"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
                >
                  See how it works <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Card>

              <Card hover>
                <div className="h-10 w-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-300 mb-4">
                  <Layers className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-white">Multi-Provider AI Routing</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                  Supports Groq, Google Gemini, OpenRouter, Cloudflare Workers AI, and custom
                  OpenAI-compatible endpoints with encrypted server-side key storage.
                </p>
                <Link
                  href="/pricing"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-violet-400 hover:text-violet-300"
                >
                  View plans <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Card>
            </div>
          </div>
        </section>

        {/* 6 WRITING TONES SHOWCASE */}
        <section className="py-20 border-t border-white/10 bg-[#070b1a]/50">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <Badge variant="cyan">6 Built-In Tones</Badge>
              <h2 className="mt-3 text-3xl font-bold text-white sm:text-4xl">
                Match the Moment in Every Thread
              </h2>
              <p className="mt-3 text-slate-400">
                Every tone is tuned to reference concrete details from the post and avoid generic AI
                phrases.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TONES.map((tone) => (
                <Card key={tone.id} hover className="p-5">
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl" aria-hidden="true">{tone.emoji}</span>
                    <h3 className="text-base font-semibold text-white">{tone.displayLabel}</h3>
                    <span className="ml-auto text-[11px] font-mono text-slate-500">
                      &le; {tone.maxChars} chars
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-400">{tone.hint}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* CHROME EXTENSION SPOTLIGHT */}
        <section className="py-20 border-t border-white/10">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="glass-card rounded-3xl p-8 sm:p-12 grid grid-cols-1 gap-10 lg:grid-cols-2 lg:items-center">
              <div className="space-y-4">
                <Badge variant="emerald">Manifest V3 Extension</Badge>
                <h2 className="text-3xl font-bold text-white">
                  Comment Right Inside Your Feed
                </h2>
                <p className="text-slate-300 leading-relaxed">
                  Connect the Social Engage AI Chrome Extension to your SaaS account in seconds. It
                  detects comment boxes on LinkedIn, Facebook, and X, reads the post context, and
                  lets you generate, edit, copy, or insert replies without leaving the tab.
                </p>
                <ul className="space-y-2.5 text-sm text-slate-300 pt-2">
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-cyan-400 shrink-0" />
                    Secure short-lived token pairing (no raw API keys in the browser)
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-cyan-400 shrink-0" />
                    Automatic Writing Persona &amp; platform toggle sync
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Check className="h-4 w-4 text-cyan-400 shrink-0" />
                    Shared monthly usage tracking across web &amp; extension
                  </li>
                </ul>
                <div className="pt-3 flex flex-wrap gap-3">
                  <a
                    href="/downloads/social-engage-ai-extension.zip"
                    download="social-engage-ai-extension.zip"
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-cyan-500 to-indigo-500 px-5 py-2.5 text-xs font-semibold text-white hover:brightness-110 transition-all"
                  >
                    <Download className="h-4 w-4" />
                    Download Chrome Extension (.zip)
                  </a>
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#060916] p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-xs font-semibold text-white">Extension Sync Preview</span>
                  <Badge variant="cyan">Connected</Badge>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Account Status</span>
                    <span className="text-emerald-400 font-medium">Authenticated</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Active Platforms</span>
                    <span className="text-slate-200">LinkedIn, Facebook, X</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Persona Sync</span>
                    <span className="text-slate-200">Cloud Profile Active</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Usage Accounting</span>
                    <span className="text-slate-200">Centralized Server Quota</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* PRICING PREVIEW */}
        <section className="py-20 border-t border-white/10 bg-[#070b1a]/40">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <Badge variant="indigo">Simple Plans</Badge>
              <h2 className="mt-3 text-3xl font-bold text-white sm:text-4xl">
                Start Free, Scale When Ready
              </h2>
              <p className="mt-3 text-slate-400">
                Transparent monthly generation allowances shared across the web studio and Chrome
                Extension.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {DEFAULT_PLANS.map((plan) => (
                <Card
                  key={plan.id}
                  hover
                  className={
                    plan.id === "pro"
                      ? "border-cyan-400/40 shadow-lg shadow-cyan-500/10"
                      : ""
                  }
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold text-white">{plan.name}</h3>
                    {plan.id === "pro" && <Badge variant="cyan">Popular</Badge>}
                  </div>
                  <div className="mt-4 flex items-baseline gap-1">
                    <span className="text-3xl font-bold text-white">${plan.price}</span>
                    <span className="text-xs text-slate-400">/ month (USD)</span>
                  </div>
                  <p className="mt-1 text-xs text-cyan-300">
                    {plan.generationLimit.toLocaleString()} AI generations / month
                  </p>
                  <ul className="mt-6 space-y-2.5 text-sm text-slate-300">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href="/signup"
                    className={`mt-6 block w-full rounded-xl py-2.5 text-center text-sm font-semibold transition-all ${
                      plan.id === "pro"
                        ? "bg-gradient-to-r from-cyan-500 via-indigo-500 to-violet-500 text-white hover:brightness-110"
                        : "border border-white/15 bg-white/5 text-white hover:bg-white/10"
                    }`}
                  >
                    {plan.price === 0 ? "Start Free" : `Choose ${plan.name}`}
                  </Link>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="py-20 border-t border-white/10">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-center text-3xl font-bold text-white mb-10">
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {FAQS.map((item) => (
                <Card key={item.q} className="p-5">
                  <h3 className="text-base font-semibold text-white">{item.q}</h3>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.a}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="py-16 border-t border-white/10 hero-glow">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <h2 className="text-3xl font-bold text-white sm:text-4xl">
              Ready to Build Meaningful Social Conversations?
            </h2>
            <p className="mt-3 text-slate-300 max-w-xl mx-auto">
              Create your free Social Engage AI account and connect your Chrome Extension in under a
              minute.
            </p>
            <div className="mt-7 flex justify-center gap-4">
              <Link
                href="/signup"
                className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-50 transition-all"
              >
                Start Free <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
