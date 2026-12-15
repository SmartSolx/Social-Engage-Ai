import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Badge, Card } from "@/components/ui/primitives";

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050814]">
      <Navbar />
      <main className="flex-1 py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
          <Badge variant="indigo">Legal</Badge>
          <h1 className="text-4xl font-bold text-white">Terms of Service</h1>
          <Card className="space-y-4 text-sm text-slate-300 leading-relaxed">
            <p>
              By using Social Engage AI, you agree to use the AI Comment Studio and Chrome
              Extension responsibly and in compliance with the terms of service of LinkedIn,
              Facebook, X, and your chosen AI provider.
            </p>
            <p>
              <strong>User Responsibility:</strong> You are responsible for reviewing and editing
              every AI-generated comment before publishing it. Social Engage AI is an assistive
              writing tool and does not guarantee specific engagement outcomes.
            </p>
            <p>
              <strong>Usage Limits &amp; Plans:</strong> Monthly generation allowances are enforced
              server-side per subscription plan. Abuse, automated scraping, or attempts to bypass
              rate limits may result in account suspension.
            </p>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
