"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, FlaskConical, KeyRound, Link2, Save, Trash2, Unlink } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import { PROVIDER_CATALOG } from "@/lib/ai/providers";
import type { AIProviderId, OAuthProviderId } from "@/lib/db/types";

interface ConnectedIdentity {
  id: string;
  provider: OAuthProviderId;
  email: string;
  displayName: string;
  username?: string;
}

interface AvailableOAuth {
  id: OAuthProviderId;
  name: string;
  configured: boolean;
}

function SettingsContent() {
  const searchParams = useSearchParams();
  const urlError = searchParams.get("error") || "";

  const [provider, setProvider] = useState<AIProviderId>("groq");
  const [model, setModel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [hasApiKey, setHasApiKey] = useState(false);
  const [apiKeyHint, setApiKeyHint] = useState("");
  const [cloudflareAccountId, setCloudflareAccountId] = useState("");
  const [cloudflareEmail, setCloudflareEmail] = useState("");
  const [customEndpoint, setCustomEndpoint] = useState("");
  const [fullName, setFullName] = useState("");

  const [connectedOAuth, setConnectedOAuth] = useState<ConnectedIdentity[]>([]);
  const [availableOAuth, setAvailableOAuth] = useState<AvailableOAuth[]>([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");
  const [testResult, setTestResult] = useState("");
  const [error, setError] = useState("");

  async function loadAll() {
    const [sRes, mRes, pRes] = await Promise.all([
      fetch("/api/settings"),
      fetch("/api/auth/me"),
      fetch("/api/auth/providers"),
    ]);
    if (sRes.ok) {
      const s = await sRes.json();
      if (s.ok && s.settings) {
        setProvider(s.settings.preferredProvider || "groq");
        setModel(s.settings.preferredModel || "");
        setHasApiKey(Boolean(s.settings.hasApiKey));
        setApiKeyHint(s.settings.apiKeyHint || "");
        setCloudflareAccountId(s.settings.cloudflareAccountId || "");
        setCloudflareEmail(s.settings.cloudflareEmail || "");
        setCustomEndpoint(s.settings.customEndpoint || "");
      }
    }
    if (mRes.ok) {
      const m = await mRes.json();
      if (m.ok && m.user) {
        setFullName(m.user.fullName || "");
      }
    }
    if (pRes.ok) {
      const p = await pRes.json();
      if (p.ok) {
        setConnectedOAuth(p.connected || []);
        setAvailableOAuth(p.available || []);
      }
    }
  }

  useEffect(() => {
    loadAll().finally(() => setLoading(false));
  }, []);

  async function handleUnlinkProvider(providerId: OAuthProviderId) {
    setError("");
    setStatusMsg("");
    const res = await fetch(`/api/auth/providers/${providerId}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setError(data.error || "Could not disconnect provider.");
      return;
    }
    await loadAll();
    setStatusMsg(`Disconnected ${providerId} sign-in method.`);
  }

  const activeProviderMeta = PROVIDER_CATALOG.find((p) => p.id === provider) || PROVIDER_CATALOG[0];

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg("");
    setError("");

    try {
      const [settingsRes, meRes] = await Promise.all([
        fetch("/api/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            preferredProvider: provider,
            preferredModel: model,
            apiKey: apiKey.trim() || undefined,
            cloudflareAccountId,
            cloudflareEmail,
            customEndpoint,
          }),
        }),
        fetch("/api/auth/me", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fullName }),
        }),
      ]);

      const sData = await settingsRes.json();
      if (!settingsRes.ok || !sData.ok) {
        setError(sData.error || "Could not save settings.");
        return;
      }
      if (!meRes.ok) {
        setError("Settings saved, but profile name update failed.");
        return;
      }

      setHasApiKey(Boolean(sData.settings.hasApiKey));
      setApiKeyHint(sData.settings.apiKeyHint || "");
      setApiKey("");
      setStatusMsg("Settings saved securely. Your API key is encrypted on the server.");
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleClearKey() {
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clearApiKey: true }),
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        setHasApiKey(false);
        setApiKeyHint("");
        setStatusMsg("Stored API key removed.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleTestAI() {
    setTesting(true);
    setTestResult("");
    setError("");
    try {
      const res = await fetch("/api/settings/test-ai", { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "AI connection test failed.");
        return;
      }
      const modeLabel =
        data.mode === "live"
          ? `Live (${data.provider} / ${data.model})`
          : "Demo Preview (no API key configured)";
      setTestResult(`${modeLabel}: "${data.comment}"`);
    } catch {
      setError("Network error during AI connection test.");
    } finally {
      setTesting(false);
    }
  }

  const displayError = error || urlError;

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Settings &amp; Connected Accounts</h1>
        <p className="text-sm text-slate-400 mt-1">
          Manage your profile, connected social login providers, and server-side AI credentials.
        </p>
      </div>

      {/* Connected Social Login Providers */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-white">Connected Sign-In Providers</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Link Google, LinkedIn, Facebook, or X to access this same unified Social Engage AI
            account.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {availableOAuth.map((item) => {
            const linked = connectedOAuth.find((c) => c.provider === item.id);
            return (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#060916]/80 px-3.5 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white">{item.name}</span>
                    {linked ? (
                      <Badge variant="emerald">Connected</Badge>
                    ) : (
                      <Badge variant="default">Not linked</Badge>
                    )}
                  </div>
                  <p className="truncate text-[11px] text-slate-400 mt-0.5">
                    {linked
                      ? linked.email || (linked.username ? `@${linked.username}` : linked.displayName)
                      : item.configured
                        ? "Ready to link"
                        : "OAuth keys not configured"}
                  </p>
                </div>

                {linked ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={connectedOAuth.length <= 1}
                    onClick={() => handleUnlinkProvider(item.id)}
                    title={
                      connectedOAuth.length <= 1
                        ? "Keep at least one sign-in provider"
                        : `Disconnect ${item.name}`
                    }
                  >
                    <Unlink className="h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <a
                    href={`/api/auth/oauth/${item.id}?link=1&next=/dashboard/settings`}
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-medium text-cyan-300 hover:bg-cyan-500/20"
                  >
                    <Link2 className="h-3 w-3" />
                    Link
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        {loading ? (
          <p className="text-sm text-slate-400">Loading settings...</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            <div>
              <label htmlFor="set-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                Full Name
              </label>
              <input
                id="set-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
              />
            </div>

            <div className="border-t border-white/10 pt-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white">AI Provider Configuration</h2>
                <Badge variant={hasApiKey ? "emerald" : "amber"}>
                  {hasApiKey ? `Key Stored (${apiKeyHint})` : "No Personal Key (Demo/Server Env)"}
                </Badge>
              </div>

              <div>
                <label htmlFor="set-provider" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Provider
                </label>
                <select
                  id="set-provider"
                  value={provider}
                  onChange={(e) => setProvider(e.target.value as AIProviderId)}
                  className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                >
                  {PROVIDER_CATALOG.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.badge}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-[11px] text-slate-400">{activeProviderMeta.freeTierNote}</p>
              </div>

              {provider === "cloudflare" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="cf-acc" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Cloudflare Account ID
                    </label>
                    <input
                      id="cf-acc"
                      type="text"
                      value={cloudflareAccountId}
                      onChange={(e) => setCloudflareAccountId(e.target.value)}
                      placeholder="32-char Account ID"
                      className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="cf-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Cloudflare Email (optional for Global Key)
                    </label>
                    <input
                      id="cf-email"
                      type="email"
                      value={cloudflareEmail}
                      onChange={(e) => setCloudflareEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {provider === "custom" && (
                <div>
                  <label htmlFor="custom-ep" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Custom OpenAI-Compatible Endpoint URL
                  </label>
                  <input
                    id="custom-ep"
                    type="url"
                    value={customEndpoint}
                    onChange={(e) => setCustomEndpoint(e.target.value)}
                    placeholder="https://api.example.com/v1/chat/completions"
                    className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="set-key" className="text-xs font-medium text-slate-300">
                    API Key (encrypted at rest on server)
                  </label>
                  {hasApiKey && (
                    <button
                      type="button"
                      onClick={handleClearKey}
                      className="inline-flex items-center gap-1 text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" /> Remove stored key
                    </button>
                  )}
                </div>
                <div className="relative">
                  <KeyRound className="h-4 w-4 text-slate-500 absolute left-3.5 top-3" />
                  <input
                    id="set-key"
                    type="password"
                    autoComplete="off"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={
                      hasApiKey
                        ? `Stored (${apiKeyHint}) — enter new key to replace`
                        : "Paste your provider API key (leave blank for Demo Preview)"
                    }
                    className="w-full rounded-xl border border-white/10 bg-[#060916] pl-10 pr-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="set-model" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Model Override (optional)
                </label>
                <input
                  id="set-model"
                  type="text"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder={`Default: ${activeProviderMeta.defaultModel}`}
                  className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            {displayError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
                {displayError}
              </div>
            )}
            {statusMsg && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">
                <Check className="h-4 w-4 shrink-0" />
                <span>{statusMsg}</span>
              </div>
            )}
            {testResult && (
              <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-3 text-xs text-cyan-200">
                {testResult}
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" />
                {saving ? "Saving..." : "Save Settings"}
              </Button>
              <Button type="button" variant="secondary" disabled={testing} onClick={handleTestAI}>
                <FlaskConical className="h-4 w-4" />
                {testing ? "Testing AI..." : "Test AI Connection"}
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="text-sm text-slate-400">Loading settings...</div>}>
      <SettingsContent />
    </Suspense>
  );
}
