"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Folder } from "@/lib/types";
import Sidebar, { type ActiveSection } from "@/components/home/Sidebar";
import NewFolderModal from "@/components/home/NewFolderModal";
import FocusList from "@/components/focus/FocusList";
import { useWeakPoints } from "@/lib/useWeakPoints";
import { nextFolderPosition } from "@/lib/folders";
import { persistFolderPositions } from "@/lib/persist-folders";

import MobileTabBar from "@/components/mobile/MobileTabBar";
import "../home.css";
import "./focus.css";

const ACTIVE_SECTION_KEY = "sp:home:section";

export default function FocusPage() {
  const router = useRouter();
  const { items, loading, error, add, update, remove } = useWeakPoints();
  const [folders, setFolders] = useState<Folder[]>([]);
  const [allVideos, setAllVideos] = useState<{ id: string; folder_id: string | null; created_at: string }[]>([]);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  // Safe to read the URL here: the toggle and the list only render after the
  // weak points load on the client, so server and first client render match.
  const [hideDone, setHideDone] = useState(
    () =>
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("done") === "hide",
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [foldersRes, videosRes] = await Promise.all([
        supabase.from("folders").select("*").order("position").order("created_at"),
        supabase.from("videos").select("id, folder_id, created_at").order("created_at", { ascending: false }),
      ]);
      if (cancelled) return;
      setFolders((foldersRes.data ?? []) as Folder[]);
      setAllVideos((videosRes.data ?? []) as { id: string; folder_id: string | null; created_at: string }[]);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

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
      const { data, error: err } = await supabase
        .from("folders")
        .insert({ name: input.name, color: input.color, position: nextFolderPosition(folders) })
        .select()
        .single();
      if (err) {
        console.warn("folder create failed:", err.message);
        alert("Could not create the folder. Try again.");
        return;
      }
      if (data) {
        setFolders((prev) => [...prev, data as Folder]);
        setNewFolderOpen(false);
        handleSidebarSelect({ kind: "folder", id: data.id });
      }
    },
    [folders, handleSidebarSelect],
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

  // The "hide done" filter lives in the URL (?done=hide); it is read once in
  // the state initializer above and written back here.
  const urlReady = useRef(false);
  useEffect(() => {
    if (!urlReady.current) {
      urlReady.current = true;
      return;
    }
    window.history.replaceState(null, "", hideDone ? "/focus?done=hide" : "/focus");
  }, [hideDone]);

  const visible = hideDone ? items.filter((item) => !item.completed) : items;
  const hasDone = items.some((item) => item.completed);

  return (
    <>
    <div className="home-app wp-home mobile-ok">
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
        <div className="main-inner wp-page">
          <header className="page-head">
            <h1 className="page-title">Weak points</h1>
            {hasDone && (
              <div className="page-actions">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => setHideDone((v) => !v)}
                >
                  {hideDone ? "Show done" : "Hide done"}
                </button>
              </div>
            )}
          </header>

          {error ? <p className="wp-banner">{error}</p> : null}

          {loading && items.length === 0 ? (
            <p className="wp-empty">Loading…</p>
          ) : (
            <FocusList
              items={visible}
              onAdd={add}
              onUpdate={update}
              onDelete={remove}
              emptyLabel={
                items.length > 0
                  ? "All weak points are done."
                  : "Write down what to watch for when you shadow, such as a sound you often miss. Star one to show it in the player."
              }
            />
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
