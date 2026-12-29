"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Video } from "@/lib/types";
import "./usage.css";

// Cost and storage summary. Self-contained: it fetches its own usage +
// storage data, so the Settings modal's Usage tab just renders <UsagePanel />.
// (Lifted from the former /settings page.)

interface ProviderOpenAI {
  cost: number;
  inputTokens: number;
  outputTokens: number;
  calls: number;
}
interface ProviderEleven {
  cost: number;
  audioSeconds: number;
  calls: number;
}
interface RecentEvent {
  id: string;
  label: string | null;
  provider: "openai" | "elevenlabs";
  model: string;
  kind: string;
  totalTokens: number;
  audioSeconds: number;
  cost: number;
  createdAt: string;
}
interface UsageSummary {
  ok: boolean;
  needsMigration?: boolean;
  error?: string;
  totalCost: number;
  monthCost: number;
  eventCount: number;
  tokens: { input: number; output: number; total: number };
  // Groq shares ElevenLabs' shape (audio-duration billed, no tokens).
  providers: {
    openai: ProviderOpenAI;
    elevenlabs: ProviderEleven;
    groq: ProviderEleven;
  };
  byMonth: { month: string; cost: number }[];
  recent: RecentEvent[];
}
interface LargestClip {
  id: string;
  title: string;
  bytes: number;
}

function usd(n: number): string {
  if (!Number.isFinite(n)) return "$0.00";
  if (n > 0 && n < 0.01) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(2)}`;
}
function duration(seconds: number): string {
  const m = seconds / 60;
  if (m >= 60) return `${(m / 60).toFixed(1)} h`;
  if (m >= 1) return `${Math.round(m)} min`;
  return `${Math.round(seconds)} s`;
}
function bytes(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0 B";
  const gb = n / 1e9;
  if (gb >= 1) return `${gb.toFixed(1)} GB`;
  const mb = n / 1e6;
  if (mb >= 1) return `${Math.round(mb)} MB`;
  return `${Math.max(1, Math.round(n / 1e3))} KB`;
}
function monthLabel(key: string): string {
  const [y, m] = key.split("-").map(Number);
  if (!y || !m) return key;
  return new Date(y, m - 1, 1).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });
}
function relTime(iso: string): string {
  const t = new Date(iso).getTime();
  if (!Number.isFinite(t)) return "";
  const diff = Date.now() - t;
  const min = Math.round(diff / 60000);
  if (min < 1) return "now";
  if (min < 60) return `${min}m ago`;
  const hr = Math.round(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const d = Math.round(hr / 24);
  return `${d}d ago`;
}

const KIND_LABEL: Record<string, string> = {
  translate: "Translation",
  profile: "Clip summary",
  phrase_explain: "Phrase explanation",
  transcribe: "Transcription",
};

export default function UsagePanel() {
  const [data, setData] = useState<UsageSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sizes, setSizes] = useState<Record<string, number>>({});
  const [videos, setVideos] = useState<Pick<Video, "id" | "title">[]>([]);

  const loadUsage = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/usage");
      const json = (await res.json()) as UsageSummary;
      if (!json.ok && !json.needsMigration) {
        throw new Error(json.error || "Failed to load usage");
      }
      setData(json);
    } catch (e) {
      console.error("usage load failed:", e);
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsage();
  }, [loadUsage]);

  useEffect(() => {
    supabase
      .from("videos")
      .select("id, title")
      .then(({ data }) =>
        setVideos((data ?? []) as Pick<Video, "id" | "title">[]),
      );
  }, []);

  useEffect(() => {
    fetch("/api/storage")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.sizes) setSizes(d.sizes as Record<string, number>);
      })
      .catch(() => {});
  }, []);

  const storageTotal = useMemo(
    () => Object.values(sizes).reduce((a, b) => a + (b || 0), 0),
    [sizes],
  );

  const largestClips = useMemo<LargestClip[]>(() => {
    return videos
      .map((v) => ({
        id: v.id,
        title: v.title || "Untitled clip",
        bytes: sizes[v.id] ?? 0,
      }))
      .filter((c) => c.bytes > 0)
      .sort((a, b) => b.bytes - a.bytes)
      .slice(0, 5);
  }, [videos, sizes]);

  if (loading) {
    return <div className="usage"><p className="usage-note">Loading…</p></div>;
  }
  if (error) {
    return (
      <div className="usage">
        <p className="usage-note">
          Could not load usage.{" "}
          <button type="button" className="usage-link" onClick={loadUsage}>
            Try again
          </button>
        </p>
      </div>
    );
  }
  if (data?.needsMigration) {
    return (
      <div className="usage">
        <p className="usage-note">Usage tracking is not set up on this account yet.</p>
      </div>
    );
  }
  if (!data) return null;

  const { providers } = data;
  const transcription = [
    { name: "ElevenLabs", ...providers.elevenlabs },
    { name: "Groq", ...providers.groq },
  ].filter((p) => p.calls > 0);

  return (
    <div className="usage">
      {data.eventCount === 0 && (
        <p className="usage-note">
          No usage yet. Costs appear here after you add a clip.
        </p>
      )}

      <dl className="usage-totals">
        <div>
          <dt>This month</dt>
          <dd>{usd(data.monthCost)}</dd>
        </div>
        <div>
          <dt>All time</dt>
          <dd>{usd(data.totalCost)}</dd>
        </div>
        <div>
          <dt>Storage</dt>
          <dd>{bytes(storageTotal)}</dd>
        </div>
      </dl>

      <h3 className="usage-section-title">Cost by service</h3>
      <div className="usage-list">
        <div className="usage-row">
          <span className="usage-row-name">Translation</span>
          <span className="usage-row-meta">OpenAI</span>
          <span className="usage-row-value">{usd(providers.openai.cost)}</span>
        </div>
        {transcription.map((p) => (
          <div key={p.name} className="usage-row">
            <span className="usage-row-name">Transcription</span>
            <span className="usage-row-meta">
              {p.name}, {duration(p.audioSeconds)} of audio
            </span>
            <span className="usage-row-value">{usd(p.cost)}</span>
          </div>
        ))}
      </div>

      {data.byMonth.length > 0 && (
        <>
          <h3 className="usage-section-title">Cost by month</h3>
          <div className="usage-list">
            {data.byMonth.map((m) => (
              <div key={m.month} className="usage-row">
                <span className="usage-row-name">{monthLabel(m.month)}</span>
                <span className="usage-row-value">{usd(m.cost)}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {largestClips.length > 0 && (
        <>
          <h3 className="usage-section-title">Largest clips</h3>
          <div className="usage-list">
            {largestClips.map((c) => (
              <div key={c.id} className="usage-row">
                <span className="usage-row-name" title={c.title}>
                  {c.title}
                </span>
                <span className="usage-row-value">{bytes(c.bytes)}</span>
              </div>
            ))}
          </div>
        </>
      )}

      {data.recent.length > 0 && (
        <>
          <h3 className="usage-section-title">Recent activity</h3>
          <div className="usage-list">
            {data.recent.map((r) => (
              <div key={r.id} className="usage-row">
                <span className="usage-row-name" title={r.label ?? ""}>
                  {r.label ?? "Deleted clip"}
                </span>
                <span className="usage-row-meta">
                  {KIND_LABEL[r.kind] ?? r.kind}, {relTime(r.createdAt)}
                </span>
                <span className="usage-row-value">{usd(r.cost)}</span>
              </div>
            ))}
          </div>
        </>
      )}

      <p className="usage-disclaimer">
        Costs are estimates. Check each provider&apos;s dashboard for exact
        billing.
      </p>
    </div>
  );
}
