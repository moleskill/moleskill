"use client";

import { useState } from "react";

export function LogoutButton({ label }: { label: string }) {
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    try { await fetch("/api/auth/logout", { method: "POST" }); } finally {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- Reload so the next server render sees the cleared auth cookie.
      window.location.href = "/";
    }
  }
  return <button type="button" className="btn btn-ghost" disabled={busy} onClick={() => void logout()}>{label}</button>;
}
