import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Badge, Card } from "@/components/ui/primitives";

const STEPS = [
  {
    step: "01",
    title: "Create Your Social Engage AI Account",
    desc: "Sign up on the web platform in seconds. Your account holds your Writing Persona, AI provider configuration, platform toggles, and monthly usage allowance.",
  },
  {
    step: "02",
    title: "Define Your Writing Persona & AI Provider",
    desc: "Set your professional background, industry, audience, and preferred tone. Choose Groq, Google Gemini, OpenRouter, Cloudflare Workers AI, or a custom endpoint.",
  },
  {
    step: "03",
    title: "Connect the Chrome Extension",
    desc: "Open the extension popup and click Connect Account. Approve the device in one click so the extension syncs your persona and settings using a secure, revocable token.",
  },
  {
    step: "04",
    title: "Generate, Edit & Engage",
    desc: "Use the AI Comment Studio on the web or click the AI badge inside LinkedIn, Facebook, or X comment boxes. Review, edit, copy, or insert your comment—always under your control.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050814]">
      <Navbar />
      <main className="flex-1 py-16 sm:py-20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-4">
            <Badge variant="indigo">Workflow</Badge>
            <h1 className="text-4xl font-bold text-white sm:text-5xl">How Social Engage AI Works</h1>
            <p className="text-slate-400 max-w-2xl mx-auto">
              A unified workflow connecting your web SaaS workspace with your browser.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {STEPS.map((item) => (
              <Card key={item.step} hover>
                <span className="font-mono text-xs font-bold text-cyan-400">STEP {item.step}</span>
                <h2 className="mt-2 text-xl font-semibold text-white">{item.title}</h2>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.desc}</p>
              </Card>
            ))}
          </div>

          <div className="text-center pt-4">
            <Link
              href="/signup"
              className="inline-flex items-center gap-2 rounded-full bg-white px-7 py-3 text-sm font-semibold text-slate-950 hover:bg-cyan-50"
            >
              Get Started Free <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
