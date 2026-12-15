"use client";

import { useEffect, useState } from "react";
import { Check, Save } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";
import { TONES, type ToneId } from "@/lib/tones";

export default function WritingPersonaPage() {
  const [personaName, setPersonaName] = useState("Default Professional Voice");
  const [professionalBackground, setProfessionalBackground] = useState("");
  const [industry, setIndustry] = useState("");
  const [writingStyle, setWritingStyle] = useState("");
  const [preferredTone, setPreferredTone] = useState<ToneId>("insightful");
  const [audience, setAudience] = useState("");
  const [brandPositioning, setBrandPositioning] = useState("");
  const [customInstructions, setCustomInstructions] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/persona")
      .then((r) => r.json())
      .then((data) => {
        if (data.ok && data.persona) {
          const p = data.persona;
          setPersonaName(p.personaName || "Default Professional Voice");
          setProfessionalBackground(p.professionalBackground || "");
          setIndustry(p.industry || "");
          setWritingStyle(p.writingStyle || "");
          setPreferredTone(p.preferredTone || "insightful");
          setAudience(p.audience || "");
          setBrandPositioning(p.brandPositioning || "");
          setCustomInstructions(p.customInstructions || "");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    setError("");

    try {
      const res = await fetch("/api/persona", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          personaName,
          professionalBackground,
          industry,
          writingStyle,
          preferredTone,
          audience,
          brandPositioning,
          customInstructions,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not save persona.");
        return;
      }
      setSavedMsg("Writing Persona saved and synced for both web and Chrome Extension.");
    } catch {
      setError("Network error while saving persona.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Writing Persona</h1>
        <p className="text-sm text-slate-400 mt-1">
          Shape how Social Engage AI writes on your behalf across the web Studio and Chrome
          Extension.
        </p>
      </div>

      <Card>
        {loading ? (
          <p className="text-sm text-slate-400">Loading persona...</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="p-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Persona Name
                </label>
                <input
                  id="p-name"
                  type="text"
                  value={personaName}
                  onChange={(e) => setPersonaName(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="p-industry" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Industry / Niche
                </label>
                <input
                  id="p-industry"
                  type="text"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="e.g., B2B SaaS, FinTech, Creator Economy"
                  className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="p-bg" className="block text-xs font-medium text-slate-300 mb-1.5">
                Professional Background
              </label>
              <input
                id="p-bg"
                type="text"
                value={professionalBackground}
                onChange={(e) => setProfessionalBackground(e.target.value)}
                placeholder="e.g., Product-led SaaS founder with 8 years in growth engineering"
                className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="p-style" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Writing Style
                </label>
                <input
                  id="p-style"
                  type="text"
                  value={writingStyle}
                  onChange={(e) => setWritingStyle(e.target.value)}
                  placeholder="e.g., Practical, direct, peer-to-peer"
                  className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="p-tone" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Default Preferred Tone
                </label>
                <select
                  id="p-tone"
                  value={preferredTone}
                  onChange={(e) => setPreferredTone(e.target.value as ToneId)}
                  className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                >
                  {TONES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.displayLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="p-audience" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Target Audience
                </label>
                <input
                  id="p-audience"
                  type="text"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  placeholder="e.g., Startup founders, marketers, product managers"
                  className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="p-brand" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Personal Brand Positioning
                </label>
                <input
                  id="p-brand"
                  type="text"
                  value={brandPositioning}
                  onChange={(e) => setBrandPositioning(e.target.value)}
                  placeholder="e.g., Builder sharing practical lessons"
                  className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="p-custom" className="block text-xs font-medium text-slate-300 mb-1.5">
                Custom Instructions
              </label>
              <textarea
                id="p-custom"
                rows={3}
                value={customInstructions}
                onChange={(e) => setCustomInstructions(e.target.value)}
                placeholder="Any extra voice rules (e.g., 'Avoid jargon, prefer short questions at the end')"
                className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
                {error}
              </div>
            )}
            {savedMsg && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
                <Check className="h-4 w-4 shrink-0" />
                <span>{savedMsg}</span>
              </div>
            )}

            <Button type="submit" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? "Saving Persona..." : "Save Writing Persona"}
            </Button>
          </form>
        )}
      </Card>
    </div>
  );
}
