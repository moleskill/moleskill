"use client";

import { useState } from "react";
import { applySpeakerNames } from "@/lib/speaker-text";

type CopyTask = { id: string; title: string; owner: string | null; detail: string };

export function PreferredMeetingCopyButton({ meetingId, title, tasks, speakerNames, locale, labels }: {
  meetingId: string;
  title: string;
  tasks: CopyTask[];
  speakerNames: Record<string, string> | null;
  locale: string;
  labels: { summary: string; decisions: string; questions: string; tasks: string; copy: string; copied: string; failed: string };
}) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function copy() {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      const response = await fetch(`/api/meetings/${meetingId}/translate-view`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ includeTranscript: false }) });
      const data = await response.json().catch(() => null) as { notes?: { summary?: string; decisions?: string[]; openQuestions?: string[] }; error?: string } | null;
      if (!response.ok || !data?.notes) throw new Error("translation_failed");
      let taskTitles: Record<string, string> = {};
      if (tasks.length) {
        const taskResponse = await fetch("/api/tasks/translate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ taskIds: tasks.map((task) => task.id) }) });
        const taskData = await taskResponse.json().catch(() => null) as { translations?: Record<string, string> } | null;
        if (!taskResponse.ok || !taskData?.translations) throw new Error("translation_failed");
        taskTitles = taskData.translations;
      }
      const notes = data.notes;
      const clean = (value: string) => applySpeakerNames(value, speakerNames, locale);
      const content = [
        title,
        notes.summary ? `${labels.summary}\n${clean(notes.summary)}` : "",
        notes.decisions?.length ? `${labels.decisions}\n${notes.decisions.map((item) => `• ${clean(item)}`).join("\n")}` : "",
        notes.openQuestions?.length ? `${labels.questions}\n${notes.openQuestions.map((item) => `• ${clean(item)}`).join("\n")}` : "",
        tasks.length ? `${labels.tasks}\n${tasks.map((task) => `• ${clean(taskTitles[task.id] ?? task.title)}${task.owner ? ` · ${clean(task.owner)}` : ""}${task.detail}`).join("\n")}` : "",
      ].filter(Boolean).join("\n\n");
      await navigator.clipboard.writeText(content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setError(true);
    } finally { setBusy(false); }
  }

  return <><button type="button" className="home-copy-button" onClick={() => void copy()} disabled={busy}>{busy ? "…" : copied ? labels.copied : labels.copy}</button>{error && <span role="alert">{labels.failed}</span>}</>;
}
