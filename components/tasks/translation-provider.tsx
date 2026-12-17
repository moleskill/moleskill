"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { Languages, LoaderCircle } from "lucide-react";

type Copy = { translate: string; translating: string; showTranslation: string; showOriginal: string; failed: string; providerAuth: string; retry: string };
type TranslationState = { translations: Record<string, string>; showing: boolean; ready: boolean; translate: (taskIds: string[]) => Promise<void>; toggleShowing: () => void; invalidate: (id: string) => void };
const TaskTranslationContext = createContext<TranslationState>({ translations: {}, showing: false, ready: true, translate: async () => {}, toggleShowing: () => {}, invalidate: () => {} });

export function useTaskTranslations() {
  const state = useContext(TaskTranslationContext);
  return state.showing ? state.translations : {};
}

export function useInvalidateTaskTranslation() {
  return useContext(TaskTranslationContext).invalidate;
}

export function TranslatedTaskTitle({ id, title }: { id: string; title: string }) {
  const translations = useTaskTranslations();
  return <>{translations[id] ?? title}</>;
}

export function TaskTranslationProvider({ storageKey, children }: { storageKey: string; children: ReactNode }) {
  const [translations, setTranslations] = useState<Record<string, string>>({});
  const [showing, setShowing] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      try {
        const stored = localStorage.getItem(storageKey);
        if (stored) {
          const state = JSON.parse(stored) as { translations?: Record<string, string>; showing?: boolean };
          if (state.translations && typeof state.translations === "object") setTranslations(state.translations);
          setShowing(state.showing === true);
        }
      } catch { /* Ignore outdated or malformed local translation cache. */ }
      finally { setReady(true); }
    });
    return () => window.cancelAnimationFrame(frame);
  }, [storageKey]);

  function persist(nextTranslations: Record<string, string>, nextShowing: boolean) {
    setTranslations(nextTranslations);
    setShowing(nextShowing);
    try { localStorage.setItem(storageKey, JSON.stringify({ translations: nextTranslations, showing: nextShowing })); } catch { /* Translation remains usable for this page. */ }
  }

  async function translate(taskIds: string[]) {
    const missing = taskIds.filter((id) => !translations[id]);
    const next = { ...translations };
    for (let index = 0; index < missing.length; index += 1000) {
      const response = await fetch("/api/tasks/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskIds: missing.slice(index, index + 1000) }),
      });
      const data = await response.json().catch(() => null) as { translations?: Record<string, string>; error?: string } | null;
      if (!response.ok || !data?.translations) throw new Error(data?.error ?? "translation_failed");
      Object.assign(next, data.translations);
    }
    persist(next, true);
  }

  function invalidate(id: string) {
    if (!translations[id]) return;
    const next = { ...translations };
    delete next[id];
    persist(next, showing);
  }

  return <TaskTranslationContext.Provider value={{ translations, showing, ready, translate, toggleShowing: () => persist(translations, !showing), invalidate }}>{children}</TaskTranslationContext.Provider>;
}

export function TaskTranslationControl({ taskIds, copy, autoTranslate = false }: { taskIds: string[]; copy: Copy; autoTranslate?: boolean }) {
  const { showing, translations, ready, translate, toggleShowing } = useContext(TaskTranslationContext);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const attempted = useRef("");
  const idsKey = taskIds.join(",");
  const runTranslation = useCallback(async () => {
    if (pending) return;
    setPending(true);
    setError("");
    try { await translate(taskIds); }
    catch (cause) { setError(cause instanceof Error && cause.message === "translation_provider_auth" ? "provider_auth" : "failed"); }
    finally { setPending(false); }
  }, [pending, taskIds, translate]);
  useEffect(() => {
    if (!autoTranslate || !ready || !idsKey || attempted.current === idsKey) return;
    attempted.current = idsKey;
    void runTranslation();
  }, [autoTranslate, ready, idsKey, runTranslation]);
  async function toggle() {
    if (pending) return;
    setError("");
    if (showing) {
      toggleShowing();
      return;
    }
    await runTranslation();
  }
  return taskIds.length > 0 ? <div className="task-translation-control">
    <button type="button" onClick={() => void toggle()} disabled={pending} aria-busy={pending}>
      {pending ? <LoaderCircle className="task-translation-spinner" size={16} /> : <Languages size={16} />}
      {pending ? copy.translating : showing ? copy.showOriginal : taskIds.every((id) => translations[id]) ? copy.showTranslation : copy.translate}
    </button>
    {error && <p role="alert">{error === "provider_auth" ? copy.providerAuth : copy.failed}{error !== "provider_auth" && <button type="button" onClick={() => void runTranslation()}>{copy.retry}</button>}</p>}
  </div> : null;
}
