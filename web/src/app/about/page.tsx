import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Badge, Card } from "@/components/ui/primitives";

export default function AboutPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050814]">
      <Navbar />
      <main className="flex-1 py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-8">
          <div className="space-y-4">
            <Badge variant="indigo">About</Badge>
            <h1 className="text-4xl font-bold text-white">About Social Engage AI</h1>
            <p className="text-slate-300 text-lg leading-relaxed">
              Social Engage AI started as a focused Manifest V3 Chrome Extension designed to help
              professionals write thoughtful, post-specific comments without falling back on generic
              AI clichés.
            </p>
          </div>

          <Card className="space-y-4 text-sm text-slate-300 leading-relaxed">
            <h2 className="text-xl font-semibold text-white">Our Product Philosophy</h2>
            <p>
              Meaningful social media growth comes from genuine conversations—not spammy
              auto-commenting bots. That is why Social Engage AI always keeps you in control: every
              generated reply is presented for your review and editing before you copy or insert it.
            </p>
            <p>
              By combining a web-based SaaS dashboard with our modular Chrome Extension, your Writing
              Persona, platform preferences, and usage limits stay synchronized everywhere you work.
            </p>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
