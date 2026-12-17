"use client";

import { useEffect, useMemo, useRef, useState } from "react";

export type MeetingNotes = { summary: string; decisions: string[]; openQuestions: string[] };
type Result = { key: string; notes: MeetingNotes; transcript: string | null };
function fingerprint(value: string) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index++) hash = Math.imul(hash ^ value.charCodeAt(index), 0x01000193);
  return `${value.length}:${(hash >>> 0).toString(16)}`;
}

/** Loads the signed-in user's cached translation, generating it once when needed. */
export function usePreferredNotes(meetingId: string, source: MeetingNotes, enabled = true, transcript?: string | null, includeTranscript = false, targetLanguage = "en") {
  const { summary, decisions, openQuestions } = source;
  const sourceKey = useMemo(() => `${targetLanguage}:${fingerprint(JSON.stringify({ summary, decisions, openQuestions }))}:${includeTranscript ? fingerprint(transcript ?? "") : ""}`, [targetLanguage, summary, decisions, openQuestions, includeTranscript, transcript]);
  const [result, setResult] = useState<Result | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const requested = useRef("");

  useEffect(() => {
    if (!enabled || (!source.summary && !source.decisions.length && !source.openQuestions.length && !(includeTranscript && transcript))) return;
    const requestKey = `${meetingId}:${sourceKey}:${attempt}`;
    if (requested.current === requestKey) return;
    let cancelled = false;
    let started = false;
    const timer = window.setTimeout(() => {
      started = true;
      requested.current = requestKey;
      setLoading(true);
      setError(false);
      void fetch(`/api/meetings/${meetingId}/translate-view`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ includeTranscript }),
      }).then(async (response) => {
        const data = await response.json().catch(() => null) as { notes?: MeetingNotes; transcript?: string | null } | null;
        if (!response.ok || !data?.notes || typeof data.notes.summary !== "string" || !Array.isArray(data.notes.decisions) || !Array.isArray(data.notes.openQuestions)) throw new Error("translation_failed");
        if (!cancelled) setResult({ key: sourceKey, notes: data.notes, transcript: data.transcript ?? null });
      }).catch(() => { if (!cancelled) setError(true); })
        .finally(() => { if (!cancelled) setLoading(false); });
    }, 0);
    return () => { window.clearTimeout(timer); if (!started) cancelled = true; };
  }, [meetingId, sourceKey, enabled, attempt, includeTranscript, source.summary, source.decisions.length, source.openQuestions.length, transcript]);

  return {
    notes: result?.key === sourceKey ? result.notes : source,
    translated: result?.key === sourceKey,
    transcript: result?.key === sourceKey ? result.transcript : null,
    loading,
    error,
    retry: () => setAttempt((value) => value + 1),
  };
}
