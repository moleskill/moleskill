"use client";

import { applySpeakerNames } from "@/lib/speaker-text";
import { usePreferredNotes } from "./use-preferred-notes";
import { useEffect, useRef, useState } from "react";

export function PreferredMeetingNotes({ meetingId, summary, decisions, openQuestions, speakerNames, locale, targetLanguage, compact = false, summaryLabel, decisionsLabel, questionsLabel, expandingLabel, translatingLabel, retryLabel }: {
  meetingId: string;
  summary: string | null;
  decisions: string[];
  openQuestions: string[];
  speakerNames: Record<string, string> | null;
  locale: string;
  targetLanguage: string;
  compact?: boolean;
  summaryLabel: string;
  decisionsLabel: string;
  questionsLabel: string;
  expandingLabel: string;
  translatingLabel: string;
  retryLabel: string;
}) {
  const source = { summary: summary ?? "", decisions, openQuestions };
  const root = useRef<HTMLSpanElement>(null);
  const [inView, setInView] = useState(!compact);
  useEffect(() => {
    if (!compact || inView || !root.current) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) { setInView(true); observer.disconnect(); }
    }, { rootMargin: "120px" });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [compact, inView]);
  const preferred = usePreferredNotes(meetingId, source, !compact || inView, undefined, false, targetLanguage);
  const localize = (text: string) => applySpeakerNames(text, speakerNames, locale);
  const notes = preferred.notes;
  if (compact) return <span ref={root} className="mt-1 line-clamp-2 block text-sm leading-6 text-muted">{notes.summary ? localize(notes.summary) : summaryLabel}</span>;
  return <div className="preferred-meeting-notes">
    {notes.summary && <><p className="home-recording-summary">{localize(notes.summary)}</p><details className="home-summary-details"><summary>{summaryLabel}<span>{expandingLabel}</span></summary><p className="home-full-summary">{localize(notes.summary)}</p></details></>}
    {notes.decisions.length > 0 && <details className="home-summary-details"><summary>{decisionsLabel}<span>{notes.decisions.length}</span></summary><ul>{notes.decisions.map((item, index) => <li key={`${index}-${item}`}>{localize(item)}</li>)}</ul></details>}
    {notes.openQuestions.length > 0 && <details className="home-summary-details"><summary>{questionsLabel}<span>{notes.openQuestions.length}</span></summary><ul>{notes.openQuestions.map((item, index) => <li key={`${index}-${item}`}>{localize(item)}</li>)}</ul></details>}
    {preferred.loading && <span className="sr-only" role="status">{translatingLabel}</span>}
    {preferred.error && <button type="button" className="text-xs text-accent hover:underline" onClick={preferred.retry}>{retryLabel}</button>}
  </div>;
}
