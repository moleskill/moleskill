"use client";

import { useEffect, useState } from "react";

export function MobileMenuToggle({ label }: { label: string }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const outside = (event: PointerEvent) => {
      if (!open || !(event.target instanceof Element) || event.target.closest(".dashboard-sidebar,.mobile-menu-toggle")) return;
      setOpen(false);
      document.querySelector(".dashboard-shell")?.classList.remove("mobile-nav-open");
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  return <button type="button" className="mobile-menu-toggle" aria-label={label} aria-expanded={open} onClick={() => {
    const next = !open;
    setOpen(next);
    document.querySelector(".dashboard-shell")?.classList.toggle("mobile-nav-open", next);
  }}>{open ? "×" : "☰"}</button>;
}
