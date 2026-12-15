import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { Badge, Card } from "@/components/ui/primitives";

const PHASE_2_TOOLS = [
  {
    name: "AI Post Idea Generator",
    desc: "Generate high-signal post angles tailored to your industry and audience.",
  },
  {
    name: "AI Social Media Caption Writer",
    desc: "Draft platform-ready captions for LinkedIn, Facebook, and X.",
  },
  {
    name: "AI Content Rewriter",
    desc: "Repurpose long-form notes into crisp social posts.",
  },
  {
    name: "Saved Prompt Library",
    desc: "Store reusable engagement templates and custom directives.",
  },
];

const PHASE_3_TOOLS = [
  {
    name: "AI Audience Research",
    desc: "Identify recurring questions and topics in your target niche.",
  },
  {
    name: "AI Content Calendar",
    desc: "Plan consistent weekly engagement and publishing cadences.",
  },
  {
    name: "Brand Voice Workspace",
    desc: "Multi-persona workspace for agencies and teams.",
  },
];

export default function AIToolsPage() {
  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">AI Tools</h1>
          <p className="text-sm text-slate-400 mt-1">
            Available tools and upcoming Phase 2 &amp; Phase 3 capabilities on our roadmap.
          </p>
        </div>
      </div>

      <Card className="border-cyan-400/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-cyan-400" />
            <h2 className="text-base font-semibold text-white">AI Comment Studio</h2>
            <Badge variant="emerald">Live Now</Badge>
          </div>
          <p className="text-sm text-slate-400">
            Generate contextual, human-sounding comments across LinkedIn, Facebook, and X.
          </p>
        </div>
        <Link
          href="/dashboard/studio"
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-indigo-500 px-4 py-2 text-xs font-semibold text-white shrink-0"
        >
          Open Studio <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </Card>

      <div className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
          Phase 2 Roadmap (Coming Soon)
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {PHASE_2_TOOLS.map((tool) => (
            <Card key={tool.name} className="opacity-85">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-white">{tool.name}</h3>
                <Badge variant="amber">Coming Soon</Badge>
              </div>
              <p className="mt-2 text-xs text-slate-400">{tool.desc}</p>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
          Phase 3 Roadmap (Coming Soon)
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {PHASE_3_TOOLS.map((tool) => (
            <Card key={tool.name} className="opacity-80">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white">{tool.name}</h3>
                <Badge variant="default">Coming Soon</Badge>
              </div>
              <p className="mt-2 text-xs text-slate-400">{tool.desc}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
