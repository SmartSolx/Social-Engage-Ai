"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Puzzle, Info, Trash2 } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import type { ExtensionDevice } from "@/lib/db/types";

export default function SocialPlatformsPage() {
  const [enabledLinkedIn, setEnabledLinkedIn] = useState(true);
  const [enabledFacebook, setEnabledFacebook] = useState(true);
  const [enabledX, setEnabledX] = useState(true);
  const [devices, setDevices] = useState<ExtensionDevice[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState("");

  async function loadData() {
    const [settingsRes, meRes] = await Promise.all([
      fetch("/api/settings"),
      fetch("/api/auth/me"),
    ]);
    if (settingsRes.ok) {
      const s = await settingsRes.json();
      if (s.ok && s.settings) {
        setEnabledLinkedIn(s.settings.enabledLinkedIn !== false);
        setEnabledFacebook(s.settings.enabledFacebook !== false);
        setEnabledX(s.settings.enabledX !== false);
      }
    }
    if (meRes.ok) {
      const m = await meRes.json();
      if (m.ok) setDevices(m.extensionDevices || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function savePlatforms(next: {
    enabledLinkedIn: boolean;
    enabledFacebook: boolean;
    enabledX: boolean;
  }) {
    setSaving(true);
    setStatusMsg("");
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      if (res.ok) {
        setStatusMsg("Platform preferences saved and ready for extension sync.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function revokeDevice(id: string) {
    const res = await fetch(`/api/extension/devices/${id}`, { method: "DELETE" });
    if (res.ok) {
      setDevices((prev) => prev.filter((d) => d.id !== id));
    }
  }

  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Social Platforms &amp; Extension</h1>
        <p className="text-sm text-slate-400 mt-1">
          Control where the Chrome Extension injects comment helpers and manage connected browser
          devices.
        </p>
      </div>

      <div className="rounded-2xl border border-cyan-500/25 bg-cyan-500/5 p-4 flex items-start gap-3 text-xs text-slate-300">
        <Info className="h-4 w-4 text-cyan-400 shrink-0 mt-0.5" />
        <p>
          Enabling a platform here controls Chrome Extension comment-box detection on that website.
          Social Engage AI does <strong>not</strong> store your LinkedIn, Facebook, or X login
          credentials or post on your behalf without your review.
        </p>
      </div>

      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-white">Extension Platform Toggles</h2>
        {loading ? (
          <p className="text-sm text-slate-400">Loading settings...</p>
        ) : (
          <div className="space-y-3">
            {[
              {
                id: "linkedin",
                label: "LinkedIn",
                desc: "Feed posts & article comment boxes on linkedin.com",
                checked: enabledLinkedIn,
                onChange: (val: boolean) => {
                  setEnabledLinkedIn(val);
                  savePlatforms({ enabledLinkedIn: val, enabledFacebook, enabledX });
                },
              },
              {
                id: "facebook",
                label: "Facebook",
                desc: "Posts & group comment boxes on facebook.com",
                checked: enabledFacebook,
                onChange: (val: boolean) => {
                  setEnabledFacebook(val);
                  savePlatforms({ enabledLinkedIn, enabledFacebook: val, enabledX });
                },
              },
              {
                id: "x",
                label: "X (Twitter)",
                desc: "Reply modals & thread reply boxes on x.com / twitter.com",
                checked: enabledX,
                onChange: (val: boolean) => {
                  setEnabledX(val);
                  savePlatforms({ enabledLinkedIn, enabledFacebook, enabledX: val });
                },
              },
            ].map((item) => (
              <label
                key={item.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#060916] p-4 cursor-pointer hover:border-cyan-500/30 transition-colors"
              >
                <div>
                  <p className="text-sm font-semibold text-white">{item.label}</p>
                  <p className="text-xs text-slate-400">{item.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={item.checked}
                  disabled={saving}
                  onChange={(e) => item.onChange(e.target.checked)}
                  className="h-4 w-4 accent-cyan-400 cursor-pointer"
                />
              </label>
            ))}
          </div>
        )}
        {statusMsg && <p className="text-xs text-emerald-400">{statusMsg}</p>}
      </Card>

      <Card className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-white">Connected Chrome Extensions</h2>
            <p className="text-xs text-slate-400">
              Devices authorized to generate comments under your account.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/downloads/social-engage-ai-extension.zip"
              download="social-engage-ai-extension.zip"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5 text-cyan-400" />
              Download Extension (.zip)
            </a>
            <Link
              href="/extension-connect"
              className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-400/40 bg-cyan-500/10 px-3.5 py-2 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20"
            >
              <Puzzle className="h-3.5 w-3.5" />
              Pair New Extension
            </Link>
          </div>
        </div>

        {devices.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-xs text-slate-400">
            No Chrome Extension devices connected yet. Open the Social Engage AI extension popup in
            Chrome and click &ldquo;Connect Account&rdquo;.
          </div>
        ) : (
          <div className="space-y-2.5">
            {devices.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#060916] px-4 py-3"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white">{d.deviceName}</span>
                    <Badge variant="emerald">Active</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Last seen: {new Date(d.lastSeenAt).toLocaleString()}
                  </p>
                </div>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() => revokeDevice(d.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Revoke
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
