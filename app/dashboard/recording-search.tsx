"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function RecordingSearch({ value, placeholder, label, clearLabel }: { value: string; placeholder: string; label: string; clearLabel: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const currentParams = params.toString();
  const [draft, setDraft] = useState({ source: value, query: value });
  const query = draft.source === value ? draft.query : value;
  useEffect(() => {
    if (query === value) return;
    const timer = window.setTimeout(() => {
      const next = new URLSearchParams(currentParams);
      if (query.trim()) next.set("q", query.trim()); else next.delete("q");
      router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query, value, currentParams, pathname, router]);
  const navigate = (nextValue: string) => {
    const next = new URLSearchParams(currentParams);
    if (nextValue.trim()) next.set("q", nextValue.trim()); else next.delete("q");
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };
  const changeQuery = (next: string) => setDraft({ source: value, query: next });
  return <span className="recording-search-wrap"><input id="meeting-search" name="q" type="search" value={query} onChange={(event) => changeQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") { event.preventDefault(); changeQuery(""); navigate(""); } if (event.key === "Enter") { event.preventDefault(); navigate(query); } }} maxLength={120} placeholder={placeholder} aria-label={label} className="input min-w-0 flex-1 basis-56" />{query && <button type="button" className="search-clear" aria-label={clearLabel} title={clearLabel} onClick={() => { changeQuery(""); navigate(""); }}>×</button>}</span>;
}
