"use client";

import Link from "next/link";

// Profile tab. Email is passed in from the modal (which already resolved the
// session user), so this stays presentational. Sign out lives in the profile
// menu, not here.
export default function ProfilePanel({ email }: { email: string | null }) {
  const initial = (email?.trim()?.[0] ?? "?").toUpperCase();

  return (
    <div className="set-panel">
      <div className="set-profile-row">
        <span className="set-avatar-lg" aria-hidden="true">
          {initial}
        </span>
        <div className="set-profile-email">{email ?? "Signed in"}</div>
      </div>

      <div className="set-field">
        <div className="set-field-label">Password</div>
        <p className="set-field-help">
          Set a password to sign in with your email. This also works if you
          signed up with Google.
        </p>
        <Link href="/auth/reset-password" className="set-btn">
          Change password
        </Link>
      </div>
    </div>
  );
}
