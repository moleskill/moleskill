"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pause, Play, RotateCcw, RotateCw, Star, Pencil, Share2, Trash2, FileText, ListChecks, MessagesSquare, Captions, Languages, LoaderCircle } from "lucide-react";
import { ConfirmSheet } from "@/components/ui/sheet";
import { IconButton, Modal as Sheet, Tabs } from "@/components/ui/app-components";
import { useToast } from "@/components/ui/toast";
import { downloadText, seekAndPlay } from "@/lib/audio-client";
import { parseTranscript, toSrt, clock } from "@/lib/transcript";
import { speakerNumber } from "@/lib/speakers";
import { applySpeakerNames } from "@/lib/speaker-text";
import { formatDuration, offsetTranscript } from "@/lib/meeting-detail";
import { formatDate, formatDateTime, joinDateParts } from "@/lib/format-date";
import { TaskItem } from "@/app/dashboard/client";
import type { TaskLabels } from "@/lib/task-labels";
import type { TaskDto } from "@/lib/task-dto";
import { TaskTranslationControl } from "@/components/tasks/translation-provider";

type DetailPart = {
  id: string; title: string; summary: string | null; decisions: string[]; openQuestions: string[]; transcript: string | null;
  status: "PROCESSING" | "DONE" | "ERROR"; error: string | null; processingStage: string | null; recordedAt: string | null; durationSec: number | null;
  audioDeleted: boolean; speakerNames: Record<string, string> | null; tasks: TaskDto[];
};
type Props = {
  id: string; title: string; tags: string[]; favorite: boolean; status: DetailPart["status"]; error: string | null; processingStage: string | null;
  parts: DetailPart[]; tasks: TaskDto[]; labels: Record<string, string>; taskLabels: TaskLabels; locale: string; timeZone: string; uploaderName: string | null; canEdit: boolean; canDelete: boolean; canShare: boolean;
  speakerCodes: string[]; speakerSamples: Record<string, { text: string; time: number }>; speakerSuggestions: string[]; autoPromptNames: boolean;
  previousId: string | null; nextId: string | null; t: Record<string, string>;
};

function formatStamp(seconds: number) { return clock(seconds); }
const ERROR_KEYS: Record<string, string> = { INVALID_AUDIO: "errorInvalidAudio", NO_SPEECH: "errorNoSpeech", RATE_LIMIT: "errorRateLimit", STT_API_AUTH: "errorDeepgramAuth", LLM_API_AUTH: "errorGroqAuth", STT_API_KEY_MISSING: "errorDeepgramKey", LLM_API_KEY_MISSING: "errorGroqKey", NETWORK_ERROR: "errorNetwork" };

export function MeetingDetailClient(props: Props) {
  const { id, t } = props;
  const router = useRouter();
  const toast = useToast();
  const [activeId, setActiveId] = useState(id);
  const active = props.parts.find((part) => part.id === activeId) ?? props.parts[0]!;
  const offsets = useMemo(() => props.parts.map((_, index) => props.parts.slice(0, index).reduce((total, part) => total + (part.durationSec ?? 0), 0)), [props.parts]);
  const activeIndex = Math.max(0, props.parts.findIndex((part) => part.id === active.id));
  const offset = offsets[activeIndex] ?? 0;
  const [title, setTitle] = useState(props.title);
  const [titleDraft, setTitleDraft] = useState(props.title);
  const [titleEditing, setTitleEditing] = useState(false);
  const [favorite, setFavorite] = useState(props.favorite);
  const [tab, setTab] = useState<"summary" | "transcript" | "tasks" | "ask">("summary");
  const [audioUrl, setAudioUrl] = useState("");
  const audio = useRef<HTMLAudioElement>(null);
  const [playTime, setPlayTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [follow, setFollow] = useState(true);
  const [query, setQuery] = useState("");
  const [matchIndex, setMatchIndex] = useState(0);
  const [editingTranscript, setEditingTranscript] = useState(false);
  const [transcriptDraft, setTranscriptDraft] = useState(active.transcript ?? "");
  const [translated, setTranslated] = useState("");
  const [transcriptTranslating, setTranscriptTranslating] = useState(false);
  const [transcriptTranslationError, setTranscriptTranslationError] = useState("");
  const [translatedSummary, setTranslatedSummary] = useState<{ summary: string; decisions: string[]; openQuestions: string[] } | null>(null);
  const [summaryTranslating, setSummaryTranslating] = useState(false);
  const [showTranslatedSummary, setShowTranslatedSummary] = useState(false);
  const [summaryTranslateError, setSummaryTranslateError] = useState("");
  const activeIdRef = useRef(active.id);
  const [speakerNames, setSpeakerNames] = useState<Record<string, string>>(active.speakerNames ?? {});
  const [speakerNameDraft, setSpeakerNameDraft] = useState<Record<string, string>>(active.speakerNames ?? {});
  const [nameSheetOpen, setNameSheetOpen] = useState(props.autoPromptNames);
  const [shareOpen, setShareOpen] = useState(false);
  const [askText, setAskText] = useState("");
  const [askAnswer, setAskAnswer] = useState("");
  const [askSources, setAskSources] = useState<{ start: number; end: number; quote: string }[]>([]);
  const [asking, setAsking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const deleteLock = useRef(false);

  useEffect(() => {
    const resetTimer = window.setTimeout(() => {
      setAudioUrl(""); setPlayTime(0); setPlaying(false); setTranslated(""); setTranscriptTranslating(false); setTranscriptTranslationError(""); setTranslatedSummary(null); setShowTranslatedSummary(false); setSummaryTranslateError(""); setSummaryTranslating(false); setEditingTranscript(false);
      setTranscriptDraft(active.transcript ?? ""); setSpeakerNames(active.speakerNames ?? {}); setSpeakerNameDraft(active.speakerNames ?? {});
    }, 0);
    if (active.audioDeleted) return () => window.clearTimeout(resetTimer);
    let stopped = false;
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch(`/api/meetings/${active.id}/audio-url`, { cache: "no-store" });
        const data = await response.json() as { url?: string };
        if (response.ok && data.url && !stopped) setAudioUrl(data.url);
      } catch { /* The signed URL can be requested again when the tab becomes visible. */ }
    };
    void refresh();
    const timer = window.setInterval(() => { void refresh(); }, 8 * 60_000);
    document.addEventListener("visibilitychange", refresh);
    return () => { stopped = true; window.clearTimeout(resetTimer); window.clearInterval(timer); document.removeEventListener("visibilitychange", refresh); };
  }, [active.id, active.audioDeleted, active.transcript, active.speakerNames]);

  useEffect(() => {
    if (active.status !== "PROCESSING") return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const poll = async () => {
      if (document.visibilityState === "visible") {
        try {
          const response = await fetch("/api/meetings/status", { cache: "no-store" });
          if (response.ok) {
            const data = await response.json() as { meetings?: { id: string; status: string; processingStage: string | null }[] };
            const current = data.meetings?.find((meeting) => meeting.id === active.id);
            if (!current || current.status !== "PROCESSING") { router.refresh(); return; }
          }
        } catch { /* Keep polling while visible. */ }
      }
      if (!stop) timer = setTimeout(poll, 3000);
    };
    void poll();
    return () => { stop = true; clearTimeout(timer); };
  }, [active.id, active.status, router]);

  const lines = useMemo(() => parseTranscript(translated || active.transcript || ""), [active.transcript, translated]);
  const timelineMarkers = useMemo(() => {
    const timed = lines.filter((line) => line.time !== null);
    const step = Math.max(1, Math.ceil(timed.length / 96));
    return timed.filter((_, index) => index % step === 0).slice(0, 96);
  }, [lines]);
  const searchMatches = useMemo(() => query.trim() ? lines.filter((line) => line.text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())) : [], [lines, query]);
  const totalDuration = props.parts.reduce((sum, part) => sum + (part.durationSec ?? 0), 0);

  async function saveTitle(event: React.FormEvent) {
    event.preventDefault();
    const next = titleDraft.trim();
    if (!next) return;
    setTitle(next); setTitleEditing(false);
    const response = await fetch(`/api/meetings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title: next }) });
    if (!response.ok) { setTitle(props.title); setTitleDraft(props.title); toast({ message: t.mdSaveFailed }); }
  }

  async function saveNames(names: Record<string, string>) {
    const clean = Object.fromEntries(Object.entries(names).map(([key, value]) => [key, value.trim().slice(0, 40)]).filter(([, value]) => value));
    const response = await fetch(`/api/meetings/${active.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ speakerNames: clean }) });
    if (!response.ok) { toast({ message: t.mdSaveFailed }); return false; }
    setSpeakerNames(clean); setSpeakerNameDraft(clean); setNameSheetOpen(false);
    toast({ message: t.mdNamesSaved, actionLabel: t.mdShare, action: () => setShareOpen(true) });
    router.refresh();
    return true;
  }

  async function toggleFavorite() {
    const next = !favorite; setFavorite(next);
    const response = await fetch(`/api/meetings/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ favorite: next }) });
    if (!response.ok) setFavorite(!next);
  }

  async function translateTranscript(silent = false) {
    const requestedId = active.id;
    setTranscriptTranslating(true);
    setTranscriptTranslationError("");
    try {
      const response = await fetch(`/api/meetings/${requestedId}/translate`, { method: "POST" });
      const data = await response.json().catch(() => null) as { transcript?: string; error?: string } | null;
      if (!response.ok || !data?.transcript) throw new Error(data?.error ?? "translation_failed");
      if (activeIdRef.current === requestedId) setTranslated(data.transcript);
    } catch (error) {
      if (activeIdRef.current === requestedId) {
        const message = error instanceof Error && error.message === "translation_provider_auth" ? t.translationProviderAuth : t.mdTranslateFailed;
        setTranscriptTranslationError(message);
        if (!silent) toast({ message });
      }
    } finally {
      if (activeIdRef.current === requestedId) setTranscriptTranslating(false);
    }
  }

  async function translateSummary(force = false) {
    if (!force && showTranslatedSummary) { setShowTranslatedSummary(false); return; }
    if (translatedSummary) { setShowTranslatedSummary(true); return; }
    const requestedId = active.id;
    setSummaryTranslating(true);
    setSummaryTranslateError("");
    try {
      const response = await fetch(`/api/meetings/${requestedId}/translate-view`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ includeTranscript: false }) });
      const data = await response.json().catch(() => null) as { notes?: { summary?: string; decisions?: string[]; openQuestions?: string[] }; error?: string } | null;
      if (!response.ok || !data?.notes || typeof data.notes.summary !== "string") throw new Error(data?.error ?? "translation_failed");
      if (activeIdRef.current !== requestedId) return;
      setTranslatedSummary({ summary: data.notes.summary, decisions: data.notes.decisions ?? [], openQuestions: data.notes.openQuestions ?? [] });
      setShowTranslatedSummary(true);
    } catch (error) {
      if (activeIdRef.current === requestedId) setSummaryTranslateError(error instanceof Error && error.message === "translation_provider_auth" ? "translation_provider_auth" : "translation_failed");
    } finally {
      if (activeIdRef.current === requestedId) setSummaryTranslating(false);
    }
  }

  useEffect(() => {
    if (active.status !== "DONE" || (!active.transcript && !active.summary && !active.decisions.length && !active.openQuestions.length)) return;
    const requestedId = active.id;
    let stopped = false;
    const timer = window.setTimeout(() => {
      if (activeIdRef.current !== requestedId || stopped) return;
      if (active.transcript) setTranscriptTranslating(true);
      if (active.summary || active.decisions.length || active.openQuestions.length) setSummaryTranslating(true);
      void fetch(`/api/meetings/${requestedId}/translate-view`, { method: "POST" })
        .then(async (response) => {
          const data = await response.json().catch(() => null) as { notes?: { summary?: string; decisions?: string[]; openQuestions?: string[] }; transcript?: string | null; error?: string } | null;
          if (!response.ok || !data) throw new Error(data?.error ?? "translation_failed");
          if (stopped || activeIdRef.current !== requestedId) return;
          if (data.transcript) setTranslated(data.transcript);
          if (data.notes) {
            setTranslatedSummary({ summary: data.notes.summary ?? "", decisions: data.notes.decisions ?? [], openQuestions: data.notes.openQuestions ?? [] });
            setShowTranslatedSummary(true);
          }
        })
        .catch((error: unknown) => {
          if (!stopped && activeIdRef.current === requestedId) {
            const auth = error instanceof Error && error.message === "translation_provider_auth";
            if (active.transcript) setTranscriptTranslationError(auth ? t.translationProviderAuth : t.mdTranslateFailed);
            if (active.summary || active.decisions.length || active.openQuestions.length) setSummaryTranslateError(auth ? "translation_provider_auth" : "translation_failed");
          }
        })
        .finally(() => {
          if (!stopped && activeIdRef.current === requestedId) {
            setTranscriptTranslating(false);
            setSummaryTranslating(false);
          }
        });
    }, 0);
    return () => { stopped = true; window.clearTimeout(timer); };
  }, [active.id, active.status, active.transcript, active.summary, active.decisions.length, active.openQuestions.length, t.translationProviderAuth, t.mdTranslateFailed]);

  async function saveTranscript() {
    const response = await fetch(`/api/meetings/${active.id}/transcript`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ transcript: transcriptDraft }) });
    if (!response.ok) { toast({ message: t.mdSaveFailed }); return; }
    setEditingTranscript(false); setTranslated(""); router.refresh();
  }

  function seek(seconds: number) {
    const player = audio.current;
    if (!player) return;
    seekAndPlay(player, Math.max(0, seconds)); setPlayTime(Math.max(0, seconds));
  }

  function togglePlayback() {
    const player = audio.current;
    if (!player || !audioUrl) return;
    if (player.paused) void player.play().catch(() => toast({ message: t.audioUnavailable }));
    else player.pause();
  }

  useEffect(() => {
    const keyboard = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLSelectElement) return;
      const player = audio.current;
      if (!player) return;
      if (event.code === "Space") { event.preventDefault(); if (player.paused) void player.play(); else player.pause(); }
      else if (event.key === "j" || event.key === "ArrowLeft") { event.preventDefault(); seek(player.currentTime - 10); }
      else if (event.key === "l" || event.key === "ArrowRight") { event.preventDefault(); seek(player.currentTime + 10); }
    };
    window.addEventListener("keydown", keyboard);
    return () => window.removeEventListener("keydown", keyboard);
  });

  async function fetchPreferredParts() {
    const results = await Promise.all(props.parts.map(async (part) => {
      const response = await fetch(`/api/meetings/${part.id}/translate-view`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ includeTranscript: true }) });
      const data = await response.json().catch(() => null) as { notes?: { summary?: string; decisions?: string[]; openQuestions?: string[] }; transcript?: string | null; error?: string } | null;
      if (!response.ok || !data?.notes) throw new Error(data?.error ?? "translation_failed");
      return { notes: { summary: data.notes.summary ?? "", decisions: data.notes.decisions ?? [], openQuestions: data.notes.openQuestions ?? [] }, transcript: data.transcript ?? part.transcript ?? "" };
    }));
    const taskIds = [...new Set(props.parts.flatMap((part) => part.tasks.map((task) => task.id)))];
    if (!taskIds.length) return { results, taskTitles: {} as Record<string, string> };
    const response = await fetch("/api/tasks/translate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ taskIds }) });
    const data = await response.json().catch(() => null) as { translations?: Record<string, string>; error?: string } | null;
    if (!response.ok || !data?.translations) throw new Error(data?.error ?? "translation_failed");
    return { results, taskTitles: data.translations };
  }

  async function exportNotes(format: "md" | "txt") {
    let preferred: Awaited<ReturnType<typeof fetchPreferredParts>>;
    try { preferred = await fetchPreferredParts(); }
    catch { toast({ message: t.mdTranslateFailed }); return; }
    const text = [
      `# ${title}`,
      active.recordedAt ? formatDateTime(new Date(active.recordedAt), props.locale, props.timeZone, true) : "",
      ...props.parts.map((part, index) => {
        const translatedPart = preferred.results[index]!;
        const notes = [
          translatedPart.notes.summary ? applySpeakerNames(translatedPart.notes.summary, part.speakerNames, props.locale) : "",
          translatedPart.notes.decisions.length ? `\n\n${t.mdDecisions}\n${translatedPart.notes.decisions.map((item) => `- ${applySpeakerNames(item, part.speakerNames, props.locale)}`).join("\n")}` : "",
          translatedPart.notes.openQuestions.length ? `\n\n${t.mdOpenQuestions}\n${translatedPart.notes.openQuestions.map((item) => `- ${applySpeakerNames(item, part.speakerNames, props.locale)}`).join("\n")}` : "",
          part.tasks.length ? `\n\n${t.mdTasks}\n${part.tasks.map((task) => `- ${applySpeakerNames(preferred.taskTitles[task.id] ?? task.title, part.speakerNames, props.locale)}${task.owner ? ` — ${applySpeakerNames(task.owner, part.speakerNames, props.locale)}` : ""}`).join("\n")}` : "",
        ].filter(Boolean).join("");
        return `${props.parts.length > 1 ? `## ${t.mdPart} ${index + 1}\n` : ""}${notes}`;
      }),
      `\n${t.mdTranscript}\n${props.parts.map((part, index) => parseTranscript(preferred.results[index]!.transcript).map((line) => `${line.speaker ? `${applySpeakerNames(line.speaker, part.speakerNames, props.locale)}: ` : ""}${applySpeakerNames(line.text, part.speakerNames, props.locale)}`).join("\n")).join("\n\n")}`,
    ].filter(Boolean).join("\n\n");
    downloadText(`${title}.${format}`, format === "md" ? text : text.replace(/^#+ /gm, ""), format === "md" ? "text/markdown" : "text/plain");
  }

  async function exportSubtitles() {
    let preferred: Awaited<ReturnType<typeof fetchPreferredParts>>;
    try { preferred = await fetchPreferredParts(); }
    catch { toast({ message: t.mdTranslateFailed }); return; }
    const combined = props.parts.flatMap((part, index) => offsetTranscript(preferred.results[index]!.transcript, offsets[index] ?? 0).map((line) => { const name = part.speakerNames?.[line.speaker ?? ""]; return { ...line, speaker: null, text: `${name ? `${name}: ` : line.speaker ? `${t.speaker} ${speakerNumber(line.speaker)}: ` : ""}${applySpeakerNames(line.text, part.speakerNames, props.locale)}` }; }));
    downloadText(`${title}.srt`, toSrt(combined), "application/x-subrip");
  }

  async function copyPreferredNotes() {
    try {
      const preferred = await fetchPreferredParts();
      const index = Math.max(0, props.parts.findIndex((part) => part.id === active.id));
      const part = props.parts[index]!;
      const notes = preferred.results[index]!.notes;
      const text = [title, active.recordedAt ? formatDateTime(new Date(active.recordedAt), props.locale, props.timeZone, true) : "", notes.summary, ...notes.decisions, ...notes.openQuestions, ...part.tasks.map((task) => preferred.taskTitles[task.id] ?? task.title)].filter(Boolean).map((value) => applySpeakerNames(value, part.speakerNames, props.locale)).join("\n\n");
      await navigator.clipboard.writeText(text);
      toast({ message: t.mdCopied });
    } catch { toast({ message: t.mdTranslateFailed }); }
  }

  async function ask(question = askText) {
    const clean = question.trim(); if (!clean || asking) return;
    setAsking(true); setAskText(""); setAskAnswer(""); setAskSources([]);
    try {
      const response = await fetch("/api/ask", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: clean, meetingId: active.id }) });
      const data = await response.json() as { result?: { answer?: string; sources?: { start: number; end: number; quote: string }[] } };
      if (!response.ok || !data.result) throw new Error("ask_failed");
      setAskAnswer(data.result.answer ?? t.mdAskNoAnswer); setAskSources(data.result.sources ?? []);
    } catch { setAskAnswer(t.mdAskError); }
    finally { setAsking(false); }
  }

  function scheduleDelete() {
    if (!props.canDelete || deleting) return;
    setDeleteError(""); setDeleteConfirmOpen(true);
  }

  function confirmDelete() {
    if (deleteLock.current) return;
    deleteLock.current = true; setDeleting(true); setDeleteError(""); setDeleteConfirmOpen(false);
    let undone = false;
    const timer = window.setTimeout(async () => {
      if (undone) return;
      try {
        const response = await fetch(`/api/meetings/${id}`, { method: "DELETE", keepalive: true });
        if (!response.ok) throw new Error("delete_failed");
        router.push("/dashboard"); router.refresh();
      } catch {
        setDeleteError(t.deleteFailed); setDeleteConfirmOpen(true); setDeleting(false); deleteLock.current = false;
      }
    }, 8000);
    const undo = () => { undone = true; clearTimeout(timer); setDeleting(false); deleteLock.current = false; };
    window.addEventListener("pagehide", () => { if (!undone) void fetch(`/api/meetings/${id}`, { method: "DELETE", keepalive: true }); }, { once: true });
    toast({ message: `${title} · ${t.mdDeletedToast}`, actionLabel: t.mdUndo, action: undo });
  }

  async function retry() {
    const response = await fetch(`/api/meetings/${active.id}/retry`, { method: "POST" });
    if (response.ok) router.refresh();
  }

  const statusLabel = active.status === "DONE" ? t.mdStatusDone : active.status === "ERROR" ? t.mdStatusError : t.mdStatusProcessing;
  const stage = active.processingStage ?? "uploaded";
  const stageIndex = stage === "uploaded" ? 0 : stage === "transcribing" ? 1 : stage === "analyzing" ? 2 : 0;

  return <div className="meeting-detail-content">
    <header className="meeting-detail-titlebar">
      <div className="meeting-detail-title-main"><span className={`meeting-detail-status is-${active.status.toLowerCase()}`}><i />{statusLabel}</span><form className="meeting-detail-title-form" onSubmit={(event) => void saveTitle(event)}>{titleEditing ? <div className="meeting-title-edit"><input autoFocus className="input min-w-0 flex-1 text-2xl font-semibold" value={titleDraft} maxLength={120} onChange={(event) => setTitleDraft(event.target.value)} onKeyDown={(event) => { if (event.key === "Escape") { setTitleDraft(title); setTitleEditing(false); } }} /><button className="btn btn-primary min-h-11">{t.mdSave}</button><button type="button" className="btn btn-ghost min-h-11" onClick={() => { setTitleDraft(title); setTitleEditing(false); }}>{t.mdCancel}</button></div> : <h1><button type="button" onClick={() => props.canEdit && setTitleEditing(true)} title={props.canEdit ? t.mdEdit : undefined}>{title || t.mdTitlePlaceholder}{props.canEdit && <Pencil size={17} aria-hidden="true" />}</button></h1>}</form></div>
      <div className="meeting-detail-title-actions">{props.canEdit && <IconButton label={favorite ? t.removeFavorite : t.addFavorite} aria-pressed={favorite} onClick={() => void toggleFavorite()}><Star size={19} fill={favorite ? "currentColor" : "none"} /></IconButton>}{props.canShare && <button type="button" className="meeting-share-button" onClick={() => setShareOpen(true)}><Share2 size={16} />{t.mdShare}</button>}</div>
    </header>
    <div className="meeting-detail-meta">{props.uploaderName && <span>{t.wsUploadedBy.replace("{who}", props.uploaderName)}</span>}{props.parts.length > 1 && <span>{props.parts.length} {t.recPartsLabel} · {formatDuration(totalDuration)}</span>}{active.durationSec != null && props.parts.length === 1 && <span>{formatDuration(active.durationSec)}</span>}{props.speakerCodes.length > 0 && <span>{props.speakerCodes.length} {t.mdSpeakers}</span>}{active.transcript && <span>{active.transcript.trim().split(/\s+/).length.toLocaleString(props.locale)} {t.mdWords}</span>}{props.tags.map((tag) => <span className="meeting-detail-tag" key={tag}>{tag}</span>)}</div>
    {props.parts.length > 1 && <section className="meeting-parts"><h2>{t.mdChapter}</h2><div>{props.parts.map((part, index) => <button key={part.id} type="button" aria-current={part.id === active.id ? "page" : undefined} className={part.id === active.id ? "is-active" : ""} onClick={() => { activeIdRef.current = part.id; setActiveId(part.id); }}><span>{t.mdPart} {index + 1}</span><small>{formatDuration(part.durationSec) ?? "—"}</small></button>)}</div></section>}
    <section className="meeting-audio-panel">
      {active.audioDeleted ? <p role="status" className="meeting-audio-missing">{t.mdNoAudio}</p> : <>
        <div className="meeting-audio-panel-top"><span className="meeting-audio-eyebrow"><span className="meeting-audio-live-dot" />{t.audioPlayback}</span><label className="meeting-follow-toggle"><input type="checkbox" checked={follow} onChange={(event) => setFollow(event.target.checked)} />{t.mdFollow}</label></div>
        <div className="meeting-player-controls"><button type="button" className="meeting-skip-button" disabled={!audioUrl} onClick={() => seek((audio.current?.currentTime ?? 0) - 15)} aria-label={t.audioSkipBack}><RotateCcw size={17} /><small>15</small></button><button type="button" className="meeting-play-button" disabled={!audioUrl} onClick={togglePlayback} aria-label={playing ? t.pauseAudio : t.playAudio}>{playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}</button><button type="button" className="meeting-skip-button" disabled={!audioUrl} onClick={() => seek((audio.current?.currentTime ?? 0) + 15)} aria-label={t.audioSkipForward}><RotateCw size={17} /><small>15</small></button><div className="meeting-player-clock"><strong>{formatStamp(playTime + offset)}</strong><span>/</span>{formatDuration(active.durationSec) ?? "—"}</div><label className="meeting-speed-label">× <select value={speed} onChange={(event) => { const value = Number(event.target.value); setSpeed(value); if (audio.current) audio.current.playbackRate = value; }} aria-label={t.audioSpeed}>{[.75, 1, 1.25, 1.5, 2].map((value) => <option key={value} value={value}>{value}×</option>)}</select></label></div>
        <input type="range" min={0} max={active.durationSec ?? 0} step={.1} value={Math.min(playTime, active.durationSec ?? 0)} onChange={(event) => { const value = Number(event.target.value); if (audio.current) audio.current.currentTime = value; setPlayTime(value); }} className="meeting-player-range" aria-label={t.audioPlayback} disabled={!audioUrl} />
        <div className="meeting-segment-track" aria-hidden>{timelineMarkers.map((line) => <span key={line.key} style={{ background: `var(--speaker-${Math.min(speakerNumber(line.speaker ?? "s1"), 6)})` }} />)}</div>
        {audioUrl ? <audio ref={audio} preload="none" src={audioUrl} className="meeting-audio-element" onTimeUpdate={(event) => setPlayTime(event.currentTarget.currentTime)} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onLoadedMetadata={(event) => { event.currentTarget.playbackRate = speed; }} /> : <div className="meeting-audio-loading" role="status"><span className="meeting-spinner" />{t.audioPlayback}</div>}
      </>}</section>

    {active.status === "PROCESSING" && <section className="mt-6 rounded-2xl border border-line bg-surface p-5" aria-busy="true"><ol className="grid grid-cols-4 gap-2 text-center text-xs sm:text-sm">{[t.mdStageUploaded, t.mdStageTranscribing, t.mdStageAnalyzing, t.mdStageDone].map((label, index) => <li key={label} className={`rounded-lg px-2 py-3 ${index <= stageIndex ? "bg-accent-soft text-accent" : "bg-surface-2 text-muted"}`}>{label}</li>)}</ol><div className="mt-5 space-y-3"><span className="block h-4 w-2/3 animate-pulse rounded bg-fg/10"/><span className="block h-4 w-full animate-pulse rounded bg-fg/10"/><span className="block h-4 w-4/5 animate-pulse rounded bg-fg/10"/></div></section>}
    {active.status === "ERROR" && <section className="mt-6 rounded-xl border border-danger/25 bg-danger/[.04] p-4"><p role="alert" className="text-sm text-danger">{t[ERROR_KEYS[props.error ?? ""] ?? "errorProcessing"]}</p>{props.canEdit && <button className="btn btn-primary mt-3 min-h-11" onClick={() => void retry()}>{t.mdRetry}</button>}</section>}

    <div className="flex flex-wrap items-center justify-between gap-3"><Tabs items={[{ id: "summary", label: t.mdSummary }, { id: "transcript", label: t.mdTranscript }, { id: "tasks", label: t.mdTasks }, { id: "ask", label: t.mdAsk }]} active={tab} className="meeting-detail-tabs" onChange={(id) => { if (id === "summary" || id === "transcript" || id === "tasks" || id === "ask") setTab(id); }} /><TaskTranslationControl taskIds={active.tasks.map((task) => task.id)} autoTranslate copy={{ translate: t.translatePreferred, translating: t.translating, showTranslation: t.showRu, showOriginal: t.showOriginal, failed: t.translationFailed, providerAuth: t.translationProviderAuth, retry: t.tryAgain }} /></div>

    {tab === "summary" && <div className="meeting-summary-grid">
      <section className="meeting-detail-card meeting-summary-card meeting-summary-primary"><div className="meeting-section-heading"><span><FileText size={17} /></span><h2>{t.mdSummary}</h2><button type="button" className="meeting-translate-action" onClick={() => void translateSummary()} disabled={summaryTranslating || active.status !== "DONE" || (!active.summary && !active.decisions.length && !active.openQuestions.length)} aria-busy={summaryTranslating}><span className="meeting-translate-action-icon">{summaryTranslating ? <LoaderCircle size={15} className="meeting-translate-spinner" /> : <Languages size={15} />}</span>{summaryTranslating ? t.translating : showTranslatedSummary ? t.showOriginal : translatedSummary ? t.showRu : t.translatePreferred}</button></div><p>{active.summary ? applySpeakerNames(showTranslatedSummary && translatedSummary ? translatedSummary.summary : active.summary, speakerNames, props.locale) : t.mdNoSummary}</p>{summaryTranslateError && <p className="meeting-translation-error" role="alert">{summaryTranslateError === "translation_provider_auth" ? t.translationProviderAuth : t.translationFailed}{summaryTranslateError !== "translation_provider_auth" && <button type="button" onClick={() => void translateSummary()}>{t.tryAgain}</button>}</p>}</section>
      {(showTranslatedSummary && translatedSummary ? translatedSummary.decisions : active.decisions).length > 0 && <section className="meeting-detail-card meeting-summary-card"><div className="meeting-section-heading"><span><ListChecks size={17} /></span><h2>{t.mdDecisions}</h2><small>{(showTranslatedSummary && translatedSummary ? translatedSummary.decisions : active.decisions).length}</small></div><ul>{(showTranslatedSummary && translatedSummary ? translatedSummary.decisions : active.decisions).map((item, index) => <li key={index}>{applySpeakerNames(item, speakerNames, props.locale)}</li>)}</ul></section>}
      {(showTranslatedSummary && translatedSummary ? translatedSummary.openQuestions : active.openQuestions).length > 0 && <section className="meeting-detail-card meeting-summary-card"><div className="meeting-section-heading"><span><MessagesSquare size={17} /></span><h2>{t.mdOpenQuestions}</h2><small>{(showTranslatedSummary && translatedSummary ? translatedSummary.openQuestions : active.openQuestions).length}</small></div><ul>{(showTranslatedSummary && translatedSummary ? translatedSummary.openQuestions : active.openQuestions).map((item, index) => <li key={index}>{applySpeakerNames(item, speakerNames, props.locale)}</li>)}</ul></section>}
    </div>}

    {tab === "tasks" && <section className="meeting-detail-card meeting-tasks-panel"><div className="meeting-section-heading"><span><ListChecks size={17} /></span><h2>{t.mdTasks}</h2><small>{active.tasks.length}</small></div>{active.tasks.length > 0 ? <ul className="divide-y divide-line">{active.tasks.map((task) => <TaskItem key={task.id} id={`task-${task.id}`} task={task} locale={props.locale} labels={props.taskLabels} displayTitle={applySpeakerNames(task.title, speakerNames, props.locale)} displayOwner={task.owner ? applySpeakerNames(task.owner, speakerNames, props.locale) : null} readOnly={!props.canEdit} />)}</ul> : <p className="meeting-detail-empty">{t.noTasks}</p>}</section>}

    {tab === "transcript" && <section className="mt-6">
      <div className="meeting-transcript-toolbar"><label className="sr-only" htmlFor="transcript-search">{t.mdSearch}</label><input id="transcript-search" className="input min-w-48 flex-1" value={query} onChange={(event) => { setQuery(event.target.value); setMatchIndex(0); }} placeholder={t.mdSearch} /><span className="text-xs tabular-nums text-muted">{query ? searchMatches.length ? t.mdSearchCount.replace("{current}", String(Math.min(matchIndex + 1, searchMatches.length))).replace("{total}", String(searchMatches.length)) : t.mdSearchNone : ""}</span><button className="btn btn-ghost min-h-11" disabled={transcriptTranslating} onClick={() => translated ? setTranslated("") : void translateTranscript()} aria-busy={transcriptTranslating}><Captions size={16} />{transcriptTranslating ? t.translating : translated ? t.showOriginal : t.translatePreferred}</button>
        {props.canEdit && <button className="btn btn-ghost min-h-11" onClick={() => { setTranscriptDraft(active.transcript ?? ""); setEditingTranscript((value) => !value); }}>{editingTranscript ? t.mdCancel : t.mdEdit}</button>}
        {!editingTranscript && <><button className="btn btn-ghost min-h-11" onClick={() => void exportNotes("txt")}>{t.mdExportTxt}</button><button className="btn btn-ghost min-h-11" onClick={exportSubtitles}>{t.mdExportSrt}</button></>}
      </div>
      {transcriptTranslationError && <p className="meeting-translation-error" role="alert">{transcriptTranslationError}</p>}
      {editingTranscript ? <div className="mt-4"><textarea className="input min-h-80 w-full font-mono text-sm leading-6" value={transcriptDraft} onChange={(event) => setTranscriptDraft(event.target.value)} /><button className="btn btn-primary mt-3 min-h-11" onClick={() => void saveTranscript()}>{t.mdSave}</button></div> : <>
        {props.speakerCodes.length > 0 && <section className="speaker-guide mt-5" aria-label={t.mdWhoIsWho}>
          <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-semibold">{t.mdWhoIsWho}</p><p className="mt-1 text-xs text-muted">{t.mdNameSuggestions}</p></div>{props.canEdit && <button type="button" className="btn btn-ghost min-h-11" onClick={() => { setSpeakerNameDraft(speakerNames); setNameSheetOpen(true); }}>{t.mdEdit}</button>}</div>
          <div className="mt-3 flex flex-wrap gap-2">{props.speakerCodes.map((code) => <span key={code} className={`speaker-pill speaker-tone-${Math.min(speakerNumber(code), 6)}`}><i aria-hidden="true" />{speakerNames[code] || `${t.speaker} ${speakerNumber(code)}`}</span>)}</div>
        </section>}
        <div className="transcript-reading mt-4 space-y-2">{lines.map((line) => {
          const activeLine = line.time !== null && playTime >= line.time && playTime < line.time + 15;
          const matched = query && line.text.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
          return <button key={line.key} type="button" data-transcript-line={line.key} disabled={line.time === null || !audioUrl} onClick={() => { if (line.time !== null) seek(line.time); }} className={`transcript-row ${line.speaker ? `speaker-tone-${Math.min(speakerNumber(line.speaker), 6)}` : ""} ${activeLine ? "is-active" : ""}`}>
            <span className="transcript-time">{line.time === null ? "" : formatStamp(line.time + offset)}</span><span className="transcript-copy">{line.speaker && <strong className="transcript-speaker"><i aria-hidden="true" />{speakerNames[line.speaker] ?? `${t.speaker} ${speakerNumber(line.speaker)}`}</strong>}<span className="transcript-words">{matched ? line.text.split(new RegExp(`(${query.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "ig")).map((piece, index) => piece.toLocaleLowerCase() === query.trim().toLocaleLowerCase() ? <mark key={index} className="rounded bg-hl px-0.5">{piece}</mark> : piece) : applySpeakerNames(line.text, speakerNames, props.locale)}</span></span>
          </button>;
        })}</div>
      </>}
    </section>}

    {tab === "ask" && <section className="meeting-detail-card meeting-ask-panel"><div className="meeting-section-heading"><span><MessagesSquare size={17} /></span><h2>{t.mdAsk}</h2></div><div className="meeting-ask-shortcuts">{[t.mdHintDecision, t.mdHintOwner, t.mdHintRisk].map((hint) => <button key={hint} className="btn btn-ghost min-h-11" onClick={() => void ask(hint)}>{hint}</button>)}</div><form className="meeting-ask-form" onSubmit={(event) => { event.preventDefault(); void ask(); }}><input className="input min-w-0 flex-1" value={askText} onChange={(event) => setAskText(event.target.value)} placeholder={t.mdAskPlaceholder} maxLength={500} /><button className="btn btn-primary min-h-11" disabled={asking || !askText.trim()}>{asking ? t.mdAskSearching : t.mdAskButton}</button></form>{askAnswer && <article className="meeting-ask-answer"><p className="whitespace-pre-wrap leading-7">{askAnswer}</p>{askSources.map((source, index) => <button key={`${source.start}-${index}`} className="mt-3 block w-full rounded-lg border border-line p-3 text-left hover:bg-surface-2" onClick={() => seek(source.start)}><span className="font-mono text-xs text-accent">{clock(source.start + offset)}–{clock(source.end + offset)}</span><span className="mt-1 block">“{source.quote}”</span><span className="mt-1 block text-xs text-accent">{t.mdAskSources}</span></button>)}</article>}</section>}

    <div className="meeting-detail-footer">
      <button className="btn btn-ghost min-h-11" onClick={() => void copyPreferredNotes()}>{t.mdCopyNotes}</button><button className="btn btn-ghost min-h-11" onClick={() => void exportNotes("md")}>{t.mdExportMd}</button><button className="btn btn-ghost min-h-11" onClick={() => void exportNotes("txt")}>{t.mdExportTxt}</button><button className="btn btn-ghost min-h-11" onClick={exportSubtitles}>{t.mdExportSrt}</button>{props.canDelete && <button className="btn btn-ghost min-h-11 text-danger" onClick={scheduleDelete}><Trash2 size={16} />{t.mdDelete}</button>}
    </div>
    <ShareSheet open={shareOpen} onClose={() => setShareOpen(false)} meetingId={id} title={title} t={t} locale={props.locale} timeZone={props.timeZone} />
    <ConfirmSheet open={deleteConfirmOpen} onClose={() => { if (!deleting) setDeleteConfirmOpen(false); }} title={t.mdDelete} closeLabel={t.mdCancel} cancelLabel={t.mdCancel} confirmLabel={deleting ? t.deleting : t.mdDelete} onConfirm={() => void confirmDelete()}>{deleteError || t.deleteConfirm}</ConfirmSheet>
    {props.canEdit && <SpeakerNamesSheet open={nameSheetOpen && props.speakerCodes.length >= 2 && props.speakerCodes.length <= 3} onClose={() => setNameSheetOpen(false)} codes={props.speakerCodes} samples={props.speakerSamples} names={speakerNameDraft} setNames={setSpeakerNameDraft} suggestions={[...props.speakerSuggestions, ...(activeIndex > 0 ? Object.values(props.parts[0]?.speakerNames ?? {}) : [])]} onSave={saveNames} onPlay={seek} t={t} />}
    {deleting && <p className="sr-only" role="status">{t.mdDeletedToast}</p>}
  </div>;
}

function SpeakerNamesSheet({ open, onClose, codes, samples, names, setNames, suggestions, onSave, onPlay, t }: { open: boolean; onClose: () => void; codes: string[]; samples: Record<string, { text: string; time: number }>; names: Record<string, string>; setNames: (value: Record<string, string>) => void; suggestions: string[]; onSave: (value: Record<string, string>) => Promise<boolean>; onPlay: (time: number) => void; t: Record<string, string> }) {
  return <Sheet open={open} onClose={onClose} closeLabel={t.mdCancel} title={t.mdWhoIsWho}><p className="mb-4 text-sm text-muted">{t.mdNameSuggestions}</p><datalist id="speaker-sheet-suggestions">{suggestions.map((name) => <option key={name} value={name} />)}</datalist><div className="space-y-3">{codes.map((code) => <label key={code} className="block text-sm">{t.speaker} {speakerNumber(code)}<span className="mt-1 flex items-center gap-2"><input className="input min-w-0 flex-1" list="speaker-sheet-suggestions" value={names[code] ?? ""} maxLength={40} onChange={(event) => setNames({ ...names, [code]: event.target.value })} placeholder={t.mdSpeakerNameInput} /><button type="button" className="btn btn-ghost min-h-11" aria-label={t.mdSpeakerExample} onClick={() => onPlay(samples[code]?.time ?? 0)}>▶</button></span><span className="mt-1 block text-xs text-muted">{samples[code]?.text}</span></label>)}</div><div className="mt-5 flex justify-end gap-2"><button className="btn btn-ghost min-h-11" onClick={() => void onSave({})}>{t.mdSkipNames}</button><button className="btn btn-primary min-h-11" onClick={() => void onSave(names)}>{t.mdSaveNames}</button></div></Sheet>;
}

type ShareRow = { id: string; expiresAt: string; showTranscript: boolean; showAudio: boolean };
function ShareSheet({ open, onClose, meetingId, title, t, locale, timeZone }: { open: boolean; onClose: () => void; meetingId: string; title: string; t: Record<string, string>; locale: string; timeZone: string }) {
  const [days, setDays] = useState(7);
  const [showTranscript, setShowTranscript] = useState(true);
  const [showAudio, setShowAudio] = useState(false);
  const [shares, setShares] = useState<ShareRow[]>([]);
  const [url, setUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    let current = true;
    void fetch(`/api/meetings/${meetingId}/shares`, { cache: "no-store" }).then((response) => response.json()).then((data: { shares?: ShareRow[] }) => { if (current) setShares(data.shares ?? []); }).catch(() => {});
    return () => { current = false; };
  }, [open, meetingId]);
  async function create() {
    setBusy(true); setError(""); setUrl("");
    try {
      const response = await fetch(`/api/meetings/${meetingId}/shares`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ expiresInDays: days, showTranscript, showAudio }) });
      const data = await response.json() as { url?: string; share?: ShareRow };
      if (!response.ok || !data.url) throw new Error("share_failed");
      setUrl(data.url); setShares((current) => [data.share!, ...current]);
    } catch { setError(t.shareError); }
    finally { setBusy(false); }
  }
  async function revoke(shareId: string) {
    const response = await fetch(`/api/meetings/${meetingId}/shares/${shareId}`, { method: "DELETE" });
    if (response.ok) setShares((current) => current.filter((share) => share.id !== shareId));
  }
  async function copyShare() {
    try { await navigator.clipboard.writeText(url); setCopied(true); window.setTimeout(() => setCopied(false), 1500); }
    catch { setError(t.shareError); }
  }
  return <Sheet open={open} onClose={onClose} closeLabel={t.mdCancel} title={t.shareTitle.replace("{title}", title)}><label className="block text-sm text-muted">{t.shareExpires}<select className="input mt-1" value={days} onChange={(event) => setDays(Number(event.target.value))}><option value={1}>{t.share24h}</option><option value={7}>{t.share7d}</option><option value={30}>{t.share30d}</option></select></label><label className="mt-4 flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={showTranscript} onChange={(event) => setShowTranscript(event.target.checked)} />{t.shareTranscript}</label><label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={showAudio} onChange={(event) => setShowAudio(event.target.checked)} />{t.shareAudio}</label><button className="btn btn-primary mt-3 min-h-11" disabled={busy} onClick={() => void create()}>{t.shareCreate}</button>{error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}{url && <div className="mt-4 rounded-xl border border-line p-3"><p className="text-xs text-muted">{t.shareCreated}</p><div className="mt-2 flex gap-2"><input className="input min-w-0 flex-1" readOnly value={url} /><button className="btn btn-ghost min-h-11" onClick={() => void copyShare()}>{copied ? t.mdCopied : t.shareCopy}</button></div></div>}<h3 className="mt-6 text-sm font-semibold">{t.shareActive}</h3><ul className="mt-2 space-y-2">{shares.map((share) => <li key={share.id} className="flex items-center justify-between gap-3 rounded-lg border border-line p-3 text-xs"><span>{joinDateParts([formatDate(new Date(share.expiresAt), locale, timeZone, { day: "numeric", month: "short", year: "numeric" }), share.showTranscript ? t.shareTranscript : null, share.showAudio ? t.shareAudio : null])}</span><button className="btn btn-ghost min-h-11" onClick={() => void revoke(share.id)}>{t.shareRevoke}</button></li>)}</ul></Sheet>;
}
