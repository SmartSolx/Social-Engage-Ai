"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpDown,
  Check,
  ExternalLink,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Badge, Button, Card } from "@/components/ui/primitives";
import type { SavedTargetProfile, TargetProfilePlatform } from "@/lib/db/types";

type PlatformFilter = "all" | TargetProfilePlatform;
type SortOption = "newest" | "oldest" | "name_asc" | "platform";

const PLATFORM_LABELS: Record<TargetProfilePlatform, string> = {
  linkedin: "LinkedIn",
  x: "X (Twitter)",
  facebook: "Facebook",
  instagram: "Instagram",
};

function detectPlatformFromUrl(url: string): TargetProfilePlatform | null {
  const lower = url.toLowerCase();
  if (lower.includes("linkedin.com")) return "linkedin";
  if (lower.includes("x.com") || lower.includes("twitter.com")) return "x";
  if (lower.includes("facebook.com") || lower.includes("fb.com")) return "facebook";
  if (lower.includes("instagram.com")) return "instagram";
  return null;
}

export default function TargetProfilesPage() {
  const [profiles, setProfiles] = useState<SavedTargetProfile[]>([]);
  const [maxLimit, setMaxLimit] = useState(50);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [platform, setPlatform] = useState<TargetProfilePlatform>("linkedin");
  const [platformManuallyPicked, setPlatformManuallyPicked] = useState(false);
  const [profileUrl, setProfileUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Filter & Sort state
  const [platformFilter, setPlatformFilter] = useState<PlatformFilter>("all");
  const [sortBy, setSortBy] = useState<SortOption>("newest");

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPlatform, setEditPlatform] = useState<TargetProfilePlatform>("linkedin");
  const [editUrl, setEditUrl] = useState("");
  const [editNotes, setEditNotes] = useState("");

  async function loadProfiles() {
    const res = await fetch("/api/profiles");
    if (res.ok) {
      const data = await res.json();
      if (data.ok) {
        setProfiles(data.profiles || []);
        if (typeof data.maxLimit === "number") setMaxLimit(data.maxLimit);
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    loadProfiles();
  }, []);

  const isLimitReached = profiles.length >= maxLimit;

  function handleUrlChange(nextUrl: string) {
    setProfileUrl(nextUrl);
    if (!platformManuallyPicked) {
      const detected = detectPlatformFromUrl(nextUrl);
      if (detected) setPlatform(detected);
    }
  }

  const platformCounts = useMemo(() => {
    const counts: Record<PlatformFilter, number> = {
      all: profiles.length,
      linkedin: 0,
      x: 0,
      facebook: 0,
      instagram: 0,
    };
    for (const p of profiles) {
      counts[p.platform] = (counts[p.platform] || 0) + 1;
    }
    return counts;
  }, [profiles]);

  const visibleProfiles = useMemo(() => {
    const filtered =
      platformFilter === "all"
        ? [...profiles]
        : profiles.filter((p) => p.platform === platformFilter);

    filtered.sort((a, b) => {
      if (sortBy === "oldest") return a.createdAt.localeCompare(b.createdAt);
      if (sortBy === "name_asc") return a.name.localeCompare(b.name);
      if (sortBy === "platform") return a.platform.localeCompare(b.platform);
      return b.createdAt.localeCompare(a.createdAt);
    });

    return filtered;
  }, [profiles, platformFilter, sortBy]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (isLimitReached) {
      setError(`Maximum limit of ${maxLimit} saved profiles reached.`);
      return;
    }

    setError("");
    setSaving(true);
    try {
      const res = await fetch("/api/profiles", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, platform, profileUrl, notes }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not save profile.");
        return;
      }
      setProfiles((prev) => [data.profile, ...prev]);
      setName("");
      setProfileUrl("");
      setNotes("");
      setPlatformManuallyPicked(false);
    } catch {
      setError("Network error while saving target profile.");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(p: SavedTargetProfile) {
    setEditingId(p.id);
    setEditName(p.name);
    setEditPlatform(p.platform);
    setEditUrl(p.profileUrl);
    setEditNotes(p.notes || "");
    setError("");
  }

  async function handleSaveEdit(id: string) {
    setError("");
    const res = await fetch(`/api/profiles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: editName,
        platform: editPlatform,
        profileUrl: editUrl,
        notes: editNotes,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setError(data.error || "Could not update profile.");
      return;
    }
    setProfiles((prev) => prev.map((p) => (p.id === id ? data.profile : p)));
    setEditingId(null);
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/profiles/${id}`, { method: "DELETE" });
    if (res.ok) {
      setProfiles((prev) => prev.filter((p) => p.id !== id));
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Saved Target Profiles</h1>
          <p className="text-sm text-slate-400 mt-1">
            Bookmark up to {maxLimit} creators, prospects, or peers for fast daily engagement.
          </p>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#070b1a]/80 px-4 py-2 text-xs">
          <Users className="h-4 w-4 text-cyan-400" />
          <span className="text-slate-400">Saved:</span>
          <span
            className={`font-mono font-bold ${
              isLimitReached ? "text-amber-300" : "text-cyan-300"
            }`}
          >
            {profiles.length} / {maxLimit}
          </span>
        </div>
      </div>

      {isLimitReached && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200"
        >
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
          <span>
            You have reached the maximum limit of <strong>{maxLimit} saved target profiles</strong>.
            Delete an existing profile to add a new one.
          </span>
        </div>
      )}

      {/* Add New Target Profile */}
      <Card>
        <h2 className="text-base font-semibold text-white mb-4">Add Target Profile</h2>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="target-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                Name / Label
              </label>
              <input
                id="target-name"
                type="text"
                required
                disabled={isLimitReached}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Alex Rivera (SaaS Founder)"
                className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
              />
            </div>

            <div>
              <label htmlFor="target-url" className="block text-xs font-medium text-slate-300 mb-1.5">
                Profile URL (auto-detects platform)
              </label>
              <input
                id="target-url"
                type="url"
                required
                disabled={isLimitReached}
                value={profileUrl}
                onChange={(e) => handleUrlChange(e.target.value)}
                placeholder="https://www.linkedin.com/in/..."
                className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
              />
            </div>

            <div>
              <label htmlFor="target-platform" className="block text-xs font-medium text-slate-300 mb-1.5">
                Platform
              </label>
              <select
                id="target-platform"
                disabled={isLimitReached}
                value={platform}
                onChange={(e) => {
                  setPlatform(e.target.value as TargetProfilePlatform);
                  setPlatformManuallyPicked(true);
                }}
                className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none disabled:opacity-50"
              >
                <option value="linkedin">LinkedIn</option>
                <option value="x">X (Twitter)</option>
                <option value="facebook">Facebook</option>
                <option value="instagram">Instagram</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
            <div className="flex-1">
              <label htmlFor="target-notes" className="block text-xs font-medium text-slate-300 mb-1.5">
                Notes (optional)
              </label>
              <input
                id="target-notes"
                type="text"
                disabled={isLimitReached}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Posts daily about B2B growth at 9am"
                className="w-full rounded-xl border border-white/10 bg-[#060916] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
              />
            </div>
            <Button type="submit" disabled={saving || isLimitReached}>
              <Plus className="h-4 w-4" />
              {saving ? "Adding..." : "Save Profile"}
            </Button>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300"
            >
              {error}
            </div>
          )}
        </form>
      </Card>

      {/* Filter & Sort Controls + Saved List */}
      <Card className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter by platform">
            {(
              [
                { id: "all", label: "All" },
                { id: "linkedin", label: "LinkedIn" },
                { id: "x", label: "X" },
                { id: "facebook", label: "Facebook" },
                { id: "instagram", label: "Instagram" },
              ] as const
            ).map((tab) => {
              const active = platformFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setPlatformFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 text-cyan-300 border border-cyan-400/40"
                      : "bg-[#060916]/70 text-slate-400 border border-white/10 hover:text-white"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-[10px] opacity-80">
                    {platformCounts[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />
            <label htmlFor="target-sort" className="text-xs text-slate-400">
              Sort:
            </label>
            <select
              id="target-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-xl border border-white/15 bg-[#060916] px-3 py-1.5 text-xs text-white focus:border-cyan-400 focus:outline-none"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="name_asc">Name (A–Z)</option>
              <option value="platform">Platform</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="text-sm text-slate-400">Loading saved profiles...</p>
        ) : visibleProfiles.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/15 p-8 text-center text-xs text-slate-400">
            {profiles.length === 0
              ? "No target profiles saved yet. Add a LinkedIn, X, Facebook, or Instagram profile above to jump straight to their latest posts in one click."
              : `No saved profiles match the "${platformFilter}" filter.`}
          </div>
        ) : (
          <div className="space-y-3">
            {visibleProfiles.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-white/10 bg-[#060916]/80 p-4"
              >
                {editingId === p.id ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        aria-label="Edit profile name"
                        className="rounded-lg border border-white/15 bg-[#0b1124] px-3 py-2 text-xs text-white"
                      />
                      <select
                        value={editPlatform}
                        onChange={(e) => setEditPlatform(e.target.value as TargetProfilePlatform)}
                        aria-label="Edit platform"
                        className="rounded-lg border border-white/15 bg-[#0b1124] px-3 py-2 text-xs text-white"
                      >
                        <option value="linkedin">LinkedIn</option>
                        <option value="x">X (Twitter)</option>
                        <option value="facebook">Facebook</option>
                        <option value="instagram">Instagram</option>
                      </select>
                      <input
                        type="url"
                        value={editUrl}
                        onChange={(e) => setEditUrl(e.target.value)}
                        aria-label="Edit profile URL"
                        className="rounded-lg border border-white/15 bg-[#0b1124] px-3 py-2 text-xs text-white"
                      />
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        placeholder="Notes"
                        aria-label="Edit notes"
                        className="flex-1 rounded-lg border border-white/15 bg-[#0b1124] px-3 py-2 text-xs text-white"
                      />
                      <Button type="button" size="sm" onClick={() => handleSaveEdit(p.id)}>
                        <Check className="h-3.5 w-3.5" />
                        Save
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingId(null)}
                      >
                        <X className="h-3.5 w-3.5" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-white">{p.name}</span>
                        <Badge variant="indigo">{PLATFORM_LABELS[p.platform] || p.platform}</Badge>
                      </div>
                      <p className="truncate text-xs text-cyan-400/80 font-mono">{p.profileUrl}</p>
                      {p.notes && <p className="text-xs text-slate-400">{p.notes}</p>}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={p.profileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-cyan-500/20 to-indigo-500/20 border border-cyan-400/40 px-3 py-1.5 text-xs font-semibold text-cyan-200 hover:border-cyan-400 transition-all"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open Profile
                      </a>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => startEdit(p)}
                        aria-label={`Edit ${p.name}`}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="danger"
                        size="sm"
                        onClick={() => handleDelete(p.id)}
                        aria-label={`Delete ${p.name}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
