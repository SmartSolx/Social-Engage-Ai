import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Badge, Card } from "@/components/ui/primitives";

const GUIDES = [
  {
    tag: "Engagement Strategy",
    title: "Why Post-Specific Comments Outperform Generic Praise",
    summary:
      "Referencing a concrete detail or tension from the original post signals real attention and invites the author to reply.",
  },
  {
    tag: "Writing Persona",
    title: "How to Configure Your Writing Persona for Natural Replies",
    summary:
      "Pair your professional background with concise style rules so AI drafts sound like a peer in your industry.",
  },
  {
    tag: "Chrome Extension",
    title: "Connecting the Manifest V3 Extension to Your Cloud Account",
    summary:
      "Learn how short-lived device tokens keep your API keys on the server while syncing your persona across LinkedIn, Facebook, and X.",
  },
];

export default function ResourcesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[#050814]">
      <Navbar />
      <main className="flex-1 py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="space-y-4">
            <Badge variant="cyan">Resources</Badge>
            <h1 className="text-4xl font-bold text-white">Blog &amp; Guides</h1>
            <p className="text-slate-400 max-w-2xl">
              Practical playbooks for higher-signal social conversations and workflow setup.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {GUIDES.map((g) => (
              <Card key={g.title} hover className="flex flex-col justify-between">
                <div>
                  <Badge variant="indigo">{g.tag}</Badge>
                  <h2 className="mt-3 text-lg font-semibold text-white">{g.title}</h2>
                  <p className="mt-2 text-sm text-slate-400 leading-relaxed">{g.summary}</p>
                </div>
                <Link
                  href="/how-it-works"
                  className="mt-6 text-xs font-medium text-cyan-400 hover:text-cyan-300"
                >
                  Read workflow overview &rarr;
                </Link>
              </Card>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
