"use client";

import { useEffect } from "react";

/** Tilts [data-tilt] elements toward the pointer. Off for touch and reduced motion. */
export function LandingTilt() {
  useEffect(() => {
    if (!matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const cleanups = [...document.querySelectorAll<HTMLElement>("[data-tilt]")].map((el) => {
      const max = Number(el.dataset.tilt) || 8;
      const move = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * max}deg`);
        el.style.setProperty("--rx", `${(0.5 - (e.clientY - r.top) / r.height) * max}deg`);
      };
      const leave = () => { el.style.removeProperty("--rx"); el.style.removeProperty("--ry"); };
      el.addEventListener("pointermove", move);
      el.addEventListener("pointerleave", leave);
      return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
    });
    return () => cleanups.forEach((stop) => stop());
  }, []);
  return null;
}
