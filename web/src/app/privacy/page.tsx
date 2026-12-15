import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Badge, Card } from "@/components/ui/primitives";

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050814]">
      <Navbar />
      <main className="flex-1 py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
          <Badge variant="indigo">Legal</Badge>
          <h1 className="text-4xl font-bold text-white">Privacy Policy</h1>
          <Card className="space-y-4 text-sm text-slate-300 leading-relaxed">
            <p>
              Social Engage AI collects only the account information required to operate the
              service: your email address, profile name, Writing Persona configuration, platform
              preferences, and AI comment generation history when you use the Studio or connected
              Chrome Extension.
            </p>
            <p>
              <strong>API Key Handling:</strong> If you supply your own AI provider API key, it is
              encrypted on the server before storage and is never exposed to other users or
              returned in plaintext to client browsers.
            </p>
            <p>
              <strong>Browser Extension Scope:</strong> The Chrome Extension only activates on
              supported social media domains (LinkedIn, Facebook, X) to read post context when you
              click the AI trigger button. It does not sell or share your browsing history.
            </p>
            <p>
              <strong>Data Isolation:</strong> User records are isolated per account using
              server-side authorization checks and Row Level Security policies.
            </p>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
