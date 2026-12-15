import Link from "next/link";
import { Card } from "@/components/ui/primitives";

export default function HelpSupportPage() {
  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Help &amp; Support</h1>
        <p className="text-sm text-slate-400 mt-1">
          Quick setup guides for your SaaS workspace and Chrome Extension.
        </p>
      </div>

      <Card className="space-y-3 text-sm text-slate-300">
        <h2 className="text-base font-semibold text-white">1. Loading &amp; Connecting the Chrome Extension</h2>
        <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-300">
          <li>Open <code className="text-cyan-400">chrome://extensions</code> in Chrome and enable Developer Mode.</li>
          <li>Click <strong>Load unpacked</strong> and select the <code className="text-cyan-400">extension/</code> folder.</li>
          <li>Click the Social Engage AI icon, then click <strong>Connect Account</strong>.</li>
          <li>Approve the pairing request on the web page that opens. Your persona and usage limits will sync automatically.</li>
        </ol>
      </Card>

      <Card className="space-y-3 text-sm text-slate-300">
        <h2 className="text-base font-semibold text-white">2. Setting Up a Free AI Provider</h2>
        <p className="text-xs text-slate-400 leading-relaxed">
          Visit{" "}
          <Link href="/dashboard/settings" className="text-cyan-400 underline">
            Settings &amp; AI Providers
          </Link>{" "}
          to connect a free-tier API key from Groq, Google AI Studio (Gemini), OpenRouter, or
          Cloudflare Workers AI. Without an API key, Social Engage AI runs in Demo Preview mode.
        </p>
      </Card>
    </div>
  );
}
