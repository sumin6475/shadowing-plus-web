"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Folder } from "@/lib/types";
import { nextFolderPosition } from "@/lib/folders";
import { persistFolderPositions } from "@/lib/persist-folders";
import Sidebar, { type ActiveSection } from "@/components/home/Sidebar";
import NewFolderModal from "@/components/home/NewFolderModal";
import {
  applyQuickCheck,
  deriveDisplayStatus,
  type PhraseDisplayStatus,
  type PhraseQuickCheck,
} from "@/lib/phrase-srs";
import {
  PB_ORDER,
  PB_STATUS,
  PhraseCard,
  PhraseBankEmpty,
  NoResults,
  type PhraseRow,
} from "@/components/phrases/PhraseBank";
import { PlusIcon, SearchIcon } from "@/components/phrases/Icons";

import MobileTabBar from "@/components/mobile/MobileTabBar";
import "../home.css";
import "./phrases.css";

const ACTIVE_SECTION_KEY = "sp:home:section";

function zeroCounts(): Record<PhraseDisplayStatus, number> {
  return { new: 0, recognizing: 0, practicing: 0, ready: 0, refresh: 0 };
}

export default function PhrasesPage() {
  const router = useRouter();
  const [phrases, setPhrases] = useState<PhraseRow[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [allVideos, setAllVideos] = useState<{ id: string; folder_id: string | null; created_at: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<PhraseDisplayStatus | "all">("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [checks, setChecks] = useState<Record<string, { id: PhraseQuickCheck; days: number }>>({});

  const [addOpen, setAddOpen] = useState(false);
  const [text, setText] = useState("");
  const [meaning, setMeaning] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [newFolderOpen, setNewFolderOpen] = useState(false);

  // The search text and the status filter live in the URL (?q=…&status=…).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const status = params.get("status");
    if (status && (PB_ORDER as string[]).includes(status)) {
      setFilter(status as PhraseDisplayStatus);
    }
    const text = params.get("q");
    if (text) setQ(text);
  }, []);
  const urlReady = useRef(false);
  useEffect(() => {
    if (!urlReady.current) {
      urlReady.current = true;
      return;
    }
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (filter !== "all") params.set("status", filter);
    const query = params.toString();
    window.history.replaceState(null, "", query ? `/phrases?${query}` : "/phrases");
  }, [q, filter]);

  const refresh = useCallback(async () => {
    const [phrasesRes, foldersRes, videosRes] = await Promise.all([
      // select("*") so the page still loads before migration 018 is applied —
      // the learning_status/SRS columns just come back undefined and default.
      supabase
        .from("phrase_items")
        .select("*, video:videos(title, video_url)")
        .order("created_at", { ascending: false }),
      supabase.from("folders").select("*").order("position").order("created_at"),
      supabase.from("videos").select("id, folder_id, created_at").order("created_at", { ascending: false }),
    ]);
    setPhrases((phrasesRes.data ?? []) as unknown as PhraseRow[]);
    setFolders((foldersRes.data ?? []) as Folder[]);
    setAllVideos((videosRes.data ?? []) as { id: string; folder_id: string | null; created_at: string }[]);
  }, []);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        await refresh();
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refresh]);

  // Fold each phrase to its display status, sorted by last practiced (then by
  // save date for phrases never practiced).
  const withStatus = useMemo(() => {
    const now = new Date();
    return phrases
      .map((p) => ({
        p,
        display: deriveDisplayStatus(
          { learning_status: p.learning_status ?? "new", due_at: p.due_at ?? null },
          now,
        ),
      }))
      .sort((a, b) => {
        const ta = new Date(a.p.last_practiced_at ?? a.p.created_at).getTime();
        const tb = new Date(b.p.last_practiced_at ?? b.p.created_at).getTime();
        return tb - ta;
      });
  }, [phrases]);

  const counts = useMemo(() => {
    const c = zeroCounts();
    for (const { display } of withStatus) c[display] += 1;
    return c;
  }, [withStatus]);

  const query = q.trim().toLowerCase();
  const visible = useMemo(
    () =>
      withStatus.filter(({ p, display }) => {
        if (filter !== "all" && display !== filter) return false;
        if (!query) return true;
        return [p.text, p.meaning, p.usage_note, p.source_context?.sentence, p.video?.title, p.island, ...(p.tags ?? [])]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query);
      }),
    [withStatus, filter, query],
  );

  const filters = useMemo(
    () => [
      { id: "all" as const, label: "All", n: phrases.length },
      ...PB_ORDER.map((k) => ({ id: k, label: PB_STATUS[k].label, n: counts[k] })),
    ],
    [phrases.length, counts],
  );

  // ── quick-check → SRS update ───────────────────────────
  const onCheck = useCallback(async (p: PhraseRow, check: PhraseQuickCheck) => {
    const next = applyQuickCheck(
      { ease_factor: p.ease_factor ?? null, interval_days: p.interval_days ?? null, lapses: p.lapses ?? null },
      check,
    );
    // Optimistic local update.
    setPhrases((prev) =>
      prev.map((x) =>
        x.id === p.id
          ? {
              ...x,
              learning_status: next.learning_status,
              ease_factor: next.ease_factor,
              interval_days: next.interval_days,
              lapses: next.lapses,
              due_at: next.due_at,
              last_reviewed_at: next.last_reviewed_at,
              last_practiced_at: next.last_practiced_at,
            }
          : x,
      ),
    );
    setChecks((prev) => ({ ...prev, [p.id]: { id: check, days: Math.round(next.interval_days) } }));

    const { error } = await supabase
      .from("phrase_items")
      .update({
        learning_status: next.learning_status,
        ease_factor: next.ease_factor,
        interval_days: next.interval_days,
        lapses: next.lapses,
        due_at: next.due_at,
        last_reviewed_at: next.last_reviewed_at,
        last_practiced_at: next.last_practiced_at,
      })
      .eq("id", p.id);
    if (error) {
      // A missing column means migration 018_phrase_learning_status.sql is not applied.
      console.warn("phrase review update failed:", error.message);
      alert("Could not save your answer. Try again.");
    }
  }, []);

  const deletePhrase = useCallback(async (id: string) => {
    setPhrases((prev) => prev.filter((x) => x.id !== id));
    await supabase.from("phrase_items").delete().eq("id", id);
  }, []);

  const editNote = useCallback(async (p: PhraseRow) => {
    const next = window.prompt("Edit note", p.usage_note ?? "");
    if (next === null) return;
    const note = next.trim() || null;
    setPhrases((prev) => prev.map((x) => (x.id === p.id ? { ...x, usage_note: note } : x)));
    await supabase.from("phrase_items").update({ usage_note: note }).eq("id", p.id);
  }, []);

  const addManual = useCallback(
    async (e: FormEvent) => {
      e.preventDefault();
      const value = text.trim();
      if (!value || saving) return;
      setSaving(true);
      setFormError(null);
      try {
        const res = await fetch("/api/phrases", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ manual: true, text: value, meaning: meaning.trim(), usage_note: note.trim() }),
        });
        const data = (await res.json().catch(() => ({}))) as { item?: PhraseRow; alreadySaved?: boolean; error?: string };
        if (!res.ok || !data.item) {
          setFormError(data.error || "Could not save the phrase. Try again.");
          return;
        }
        if (!data.alreadySaved) {
          setPhrases((prev) => [{ ...(data.item as PhraseRow), video: null }, ...prev]);
        }
        setText("");
        setMeaning("");
        setNote("");
        setAddOpen(false);
      } catch {
        setFormError("Could not reach the server. Try again.");
      } finally {
        setSaving(false);
      }
    },
    [text, meaning, note, saving],
  );

  // ── sidebar + folders (mirrors bookmarks/page.tsx) ─────
  const handleSidebarSelect = useCallback(
    (section: ActiveSection) => {
      try {
        localStorage.setItem(ACTIVE_SECTION_KEY, JSON.stringify(section));
      } catch {
        /* ignore */
      }
      router.push("/");
    },
    [router],
  );

  const createFolder = useCallback(
    async (input: { name: string; color: string }) => {
      const { data, error } = await supabase.from("folders").insert({ name: input.name, color: input.color, position: nextFolderPosition(folders) }).select().single();
      if (error) {
        console.warn("folder create failed:", error.message);
        alert("Could not create the folder. Try again.");
        return;
      }
      if (data) {
        setFolders((prev) => [...prev, data as Folder]);
        setNewFolderOpen(false);
        handleSidebarSelect({ kind: "folder", id: data.id });
      }
    },
    [handleSidebarSelect, folders],
  );

  const renameFolder = useCallback(async (id: string, name: string) => {
    await supabase.from("folders").update({ name }).eq("id", id);
    setFolders((prev) => prev.map((f) => (f.id === id ? { ...f, name } : f)));
  }, []);

  const deleteFolder = useCallback(async (folder: Folder) => {
    if (!confirm(`Delete folder "${folder.name}"?\nIts clips stay in All clips.`)) return;
    await supabase.from("folders").delete().eq("id", folder.id);
    setFolders((prev) => prev.filter((f) => f.id !== folder.id));
  }, []);

  const setFolderColor = useCallback(async (id: string, color: string) => {
    setFolders((prev) => prev.map((f) => (f.id === id ? { ...f, color } : f)));
    await supabase.from("folders").update({ color }).eq("id", id);
  }, []);

  const reorderFolders = useCallback(async (next: Folder[]) => {
    setFolders(next);
    const err = await persistFolderPositions(next);
    if (err) {
      console.warn("folder reorder failed:", err);
      alert("Could not save the folder order. Try again.");
    }
  }, []);

  const [recentCutoff] = useState(() => Date.now() - 14 * 24 * 3600 * 1000);
  const recentCount = useMemo(
    () => allVideos.filter((v) => new Date(v.created_at).getTime() >= recentCutoff).length,
    [allVideos, recentCutoff],
  );

  return (
    <>
      <div className="home-app pb-home mobile-ok">
        <Sidebar
          active={{ kind: "all" }}
          onSelect={handleSidebarSelect}
          folders={folders}
          videos={allVideos.map((v) => ({ id: v.id, folder_id: v.folder_id }))}
          allCount={allVideos.length}
          recentCount={recentCount}
          onCreateFolder={() => setNewFolderOpen(true)}
          onRenameFolder={renameFolder}
          onDeleteFolder={deleteFolder}
          onSetFolderColor={setFolderColor}
          onReorderFolders={reorderFolders}
        />

        <NewFolderModal
          open={newFolderOpen}
          onCancel={() => setNewFolderOpen(false)}
          onCreate={createFolder}
          existingNames={folders.map((f) => f.name)}
        />

        <main className="main">
          <div className="main-inner pb-page">
            <header className="page-head">
              <h1 className="page-title">Phrase Bank</h1>
              <div className="page-actions">
                <button type="button" className="btn primary" onClick={() => setAddOpen((v) => !v)}>
                  <PlusIcon /> Add phrase
                </button>
              </div>
            </header>

            {addOpen && (
              <form className="pb-add-form" onSubmit={addManual}>
                <label>
                  Phrase
                  <input value={text} onChange={(e) => setText(e.target.value)} placeholder="take the plunge" maxLength={240} autoFocus />
                </label>
                <label>
                  Meaning <span>(optional)</span>
                  <input value={meaning} onChange={(e) => setMeaning(e.target.value)} placeholder="to start something after hesitating" maxLength={500} />
                </label>
                <label>
                  Note <span>(optional)</span>
                  <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="When you would use it" maxLength={500} />
                </label>
                {formError && <p className="pb-add-error">{formError}</p>}
                <div className="pb-add-actions">
                  <button type="submit" className="btn primary" disabled={!text.trim() || saving}>
                    {saving ? "Saving…" : "Add phrase"}
                  </button>
                  <button type="button" className="btn ghost" onClick={() => setAddOpen(false)}>
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {!loading && phrases.length > 0 && (
              <div className="pb-tools">
                <label className="pb-searchbar">
                  <SearchIcon />
                  <input
                    type="search"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    placeholder="Search phrases"
                    aria-label="Search phrases"
                  />
                </label>
                <div className="pb-filters" role="tablist" aria-label="Filter by status">
                  {filters.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      role="tab"
                      aria-selected={filter === f.id}
                      className={"pb-chip" + (filter === f.id ? " active" : "")}
                      title={f.id === "all" ? undefined : PB_STATUS[f.id].blurb}
                      onClick={() => setFilter(f.id)}
                    >
                      {f.label}
                      <span className="n">{f.n}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {loading ? (
              <p className="empty">Loading…</p>
            ) : phrases.length === 0 ? (
              <PhraseBankEmpty onAdd={() => setAddOpen(true)} />
            ) : visible.length === 0 ? (
              <NoResults q={q} onClear={() => { setQ(""); setFilter("all"); }} onAdd={() => { setText(q); setAddOpen(true); }} />
            ) : (
                <div className="pb-list">
                  {visible.map(({ p, display }) => (
                    <PhraseCard
                      key={p.id}
                      p={p}
                      displayStatus={display}
                      open={openId === p.id}
                      checked={checks[p.id] ?? null}
                      onToggle={() => setOpenId(openId === p.id ? null : p.id)}
                      onCheck={(c) => onCheck(p, c)}
                      onEditNote={() => editNote(p)}
                      onDelete={() => deletePhrase(p.id)}
                    />
                  ))}
                </div>
            )}
          </div>
        </main>
      </div>
      {/* Phones: this page has no separate mobile layout, only the tab bar. */}
      <div className="m-app m-app-nav">
        <MobileTabBar active={null} />
      </div>
    </>
  );
}
