"use client";

import { useEffect } from "react";

/** "/" focuses the search or question field on the current page. */
export function Shortcuts() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || (event.target as HTMLElement).closest("input,textarea,select,[contenteditable]")) return;
      const field = document.querySelector<HTMLElement>('main input[name="q"], main textarea, main input[type="search"]');
      if (field) { event.preventDefault(); field.focus(); }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);
  return null;
}
