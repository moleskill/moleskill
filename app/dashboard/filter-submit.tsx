"use client";

import { useEffect } from "react";

export function FilterSubmit() {
  useEffect(() => {
    const form = document.querySelector<HTMLFormElement>(".dashboard-filter-form");
    if (!form) return;
    const submit = (event: Event) => {
      if (event.target instanceof HTMLSelectElement || (event.target instanceof HTMLInputElement && event.target.type === "checkbox")) form.requestSubmit();
    };
    form.addEventListener("change", submit);
    return () => form.removeEventListener("change", submit);
  }, []);
  return null;
}
