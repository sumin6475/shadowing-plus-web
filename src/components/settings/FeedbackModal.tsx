"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { supabase } from "@/lib/supabase";
import "./feedback.css";

// Beta feedback channel. A signed-in user types free-text feedback; it's
// inserted into the `feedback` table (migration 014) via the RLS-scoped client
// (user_id fills from auth.uid()). `path` captures the current page for context.
export default function FeedbackModal({
  onClose,
}: {
  onClose: () => void;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Close on Escape. The parent mounts this only while open, so state starts
  // fresh each time and needs no reset effect.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit() {
    const msg = message.trim();
    if (!msg) return;
    setBusy(true);
    setError(null);
    const { error } = await supabase.from("feedback").insert({
      message: msg,
      path: typeof window !== "undefined" ? window.location.pathname : null,
    });
    setBusy(false);
    if (error) {
      console.warn("feedback insert failed:", error.message);
      setError("Could not send your feedback. Try again.");
      return;
    }
    setSent(true);
  }

  // Rendered at the app root, not inside the sidebar: the sidebar is its own
  // stacking context, so a dialog inside it would paint under the clip rows.
  const root =
    typeof document === "undefined"
      ? null
      : (document.querySelector(".home-app") ?? document.body);
  if (!root) return null;

  return createPortal(
    <div className="fb-backdrop" onClick={onClose}>
      <div
        className="fb-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Send feedback"
      >
        {sent ? (
          <div className="fb-done">
            <div className="fb-title">Feedback sent</div>
            <p className="fb-sub">Thank you.</p>
            <div className="fb-actions">
              <button type="button" className="fb-send" onClick={onClose}>
                Close
              </button>
            </div>
          </div>
        ) : (
          <>
            <label className="fb-title" htmlFor="fb-message">
              Send feedback
            </label>
            <textarea
              id="fb-message"
              className="fb-text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe a bug or an idea"
              rows={5}
              autoFocus
            />
            {error && <p className="fb-error">{error}</p>}
            <div className="fb-actions">
              <button type="button" className="fb-cancel" onClick={onClose}>
                Cancel
              </button>
              <button
                type="button"
                className="fb-send"
                onClick={submit}
                disabled={busy || !message.trim()}
              >
                {busy ? "Sending…" : "Send feedback"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    root,
  );
}
