import Link from "next/link";
import { ArrowUpRight, AudioLines, CalendarDays, Check, Clock3, ListTodo, Sparkles, Target } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireContext } from "@/lib/context";
import { getT } from "@/lib/i18n";
import { getToday, getUserTz } from "@/lib/today";
import { intlLocale } from "@/lib/locale";
import { dateKeyInTimeZone, startOfDayInTimeZone } from "@/lib/timezone";
import { formatDate, formatTime } from "@/lib/format-date";
import { formatDuration } from "@/lib/meeting-detail";
import { displayTitle } from "@/lib/display-title";
import { applySpeakerNames } from "@/lib/speaker-text";
import { FREE_MINUTES, FREE_SECONDS, getQuotaUsedSeconds } from "@/lib/quota";
import { AudioPlayer } from "@/components/ui/audio-player";
import { CopyButton, Poll } from "./client";
import { TaskTranslationControl, TranslatedTaskTitle } from "@/components/tasks/translation-provider";

export default async function DashboardHome() {
  const [ctx, { t, lang }, today, timeZone] = await Promise.all([requireContext(), getT(), getToday(), getUserTz()]);
  const locale = intlLocale(lang);
  const todayStart = startOfDayInTimeZone(today, timeZone);
  const weekStartDate = new Date(`${today}T12:00:00.000Z`);
  weekStartDate.setUTCDate(weekStartDate.getUTCDate() - 6);
  const weekStart = startOfDayInTimeZone(weekStartDate.toISOString().slice(0, 10), timeZone);
  const [meetingCount, openTaskCount, doneTaskCount, overdueCount, upcomingTasks, recentMeetings, quotaUsedSeconds, weekMeetings, weekTasks] = await Promise.all([
    prisma.meeting.count({ where: { workspaceId: ctx.workspace.id } }),
    prisma.task.count({ where: { workspaceId: ctx.workspace.id, done: false } }),
    prisma.task.count({ where: { workspaceId: ctx.workspace.id, done: true, updatedAt: { gte: weekStart } } }),
    prisma.task.count({ where: { workspaceId: ctx.workspace.id, done: false, dueDate: { lt: todayStart } } }),
    prisma.task.findMany({ where: { workspaceId: ctx.workspace.id, done: false, OR: [{ dueDate: { gte: todayStart } }, { dueDate: null }] }, orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { updatedAt: "desc" }], take: 5, include: { meeting: { select: { id: true, title: true, recordedAt: true, createdAt: true, speakerNames: true } } } }),
    prisma.meeting.findMany({ where: { workspaceId: ctx.workspace.id, OR: [{ seriesId: null }, { partNo: 1 }] }, orderBy: { createdAt: "desc" }, take: 3, select: { id: true, title: true, summary: true, decisions: true, openQuestions: true, tags: true, status: true, audioDeletedAt: true, recordedAt: true, createdAt: true, durationSec: true, speakerNames: true, tasks: { orderBy: [{ done: "asc" }, { dueDate: "asc" }], take: 4, select: { id: true, title: true, owner: true, dueDate: true, done: true } } } }),
    getQuotaUsedSeconds(ctx.user.id),
    prisma.meeting.findMany({ where: { workspaceId: ctx.workspace.id, createdAt: { gte: weekStart } }, select: { createdAt: true, durationSec: true } }),
    prisma.task.count({ where: { workspaceId: ctx.workspace.id, updatedAt: { gte: weekStart }, done: true } }),
  ] as const);
  const quotaRemaining = Math.floor(Math.max(0, FREE_SECONDS - quotaUsedSeconds) / 60);
  const quotaPercent = Math.min(100, quotaUsedSeconds / FREE_SECONDS * 100);
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(`${weekStartDate.toISOString().slice(0, 10)}T12:00:00.000Z`); d.setUTCDate(d.getUTCDate() + i); const key = d.toISOString().slice(0, 10); return { key, label: new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(d), seconds: weekMeetings.filter((m) => dateKeyInTimeZone(m.createdAt, timeZone) === key).reduce((sum, m) => sum + (m.durationSec ?? 0), 0) }; });
  const maxSeconds = Math.max(60, ...days.map((d) => d.seconds));
  const weeklyMinutes = Math.ceil(days.reduce((sum, d) => sum + d.seconds, 0) / 60);
  const playerCopy = { playAudio: t.playAudio, pauseAudio: t.pauseAudio, seekAudio: t.seekAudio, audioVolume: t.audioVolume, audioSpeed: t.audioSpeed, audioUnavailable: t.audioUnavailable, audioSkipBack: t.audioSkipBack, audioSkipForward: t.audioSkipForward };
  const summaryText = (meeting: (typeof recentMeetings)[number]) => [
    displayTitle(meeting.title, meeting.recordedAt ?? meeting.createdAt, lang, timeZone),
    meeting.summary ? `${t.summary}\n${applySpeakerNames(meeting.summary, meeting.speakerNames as Record<string, string> | null, lang)}` : "",
    meeting.decisions.length ? `${t.homeDecisions}\n${meeting.decisions.map((x) => `• ${x}`).join("\n")}` : "",
    meeting.openQuestions.length ? `${t.mdOpenQuestions}\n${meeting.openQuestions.map((x) => `• ${x}`).join("\n")}` : "",
    meeting.tasks.length ? `${t.homeTasks}\n${meeting.tasks.map((task) => `• ${task.title}${task.owner ? ` · ${task.owner}` : ""}${task.dueDate ? ` · ${formatDate(task.dueDate, locale, "UTC", { day: "numeric", month: "short" })}` : ""}${task.done ? ` · ${t.statusDone}` : ""}`).join("\n")}` : "",
  ].filter(Boolean).join("\n\n");
  return <div className="home-dashboard"><Poll active={recentMeetings.some((meeting) => meeting.status === "PROCESSING")} />
    <section className="home-hero">
      <div className="home-hero-copy"><span className="home-eyebrow"><Sparkles size={15} /> MoleSkill workspace</span><h1>{t.homeTitle}</h1><p>{t.homeSub}</p><Link href="/dashboard/new" className="home-hero-link"><AudioLines size={17} />{t.homeAskCta}<ArrowUpRight size={16} /></Link></div>
      <div className="home-limit-card">
        <div className="home-limit-top"><span className="home-limit-icon"><Clock3 size={19} /></span><span>{t.quotaTitle}</span><Link href="/pricing" aria-label={t.quotaPricing}><ArrowUpRight size={17} /></Link></div>
        <div className="home-quota-viz">
          <div className="home-quota-ring" role="meter" aria-label={t.quotaTitle} aria-valuemin={0} aria-valuemax={FREE_MINUTES} aria-valuenow={Math.min(FREE_MINUTES, Math.ceil(quotaUsedSeconds / 60))} style={{ background: `conic-gradient(#7653e8 ${quotaPercent}%, #e9e5f1 ${quotaPercent}% 100%)` }}>
            <span className="home-quota-center"><strong>{quotaRemaining}</strong><small>{t.quotaAvailable}</small></span>
          </div>
          <div className="home-quota-legend">
            <span><i className="is-used" /><span><small>{t.quotaUsed}</small><strong>{Math.ceil(quotaUsedSeconds / 60)} {t.minutes}</strong></span></span>
            <span><i className="is-available" /><span><small>{t.quotaAvailable}</small><strong>{quotaRemaining} {t.minutes}</strong></span></span>
            <small className="home-quota-total">{t.quotaOf}</small>
          </div>
        </div>
        <span className="home-limit-note">{t.homePricingNote}</span>
      </div>
      <div className="home-orb home-orb-one" /><div className="home-orb home-orb-two" />
    </section>
    <section className="home-stat-grid" aria-label={t.homeStatsTitle}>
      <Link href="/dashboard/meetings" className="home-stat-card"><span className="home-stat-icon tone-violet"><AudioLines size={19} /></span><span><strong>{meetingCount}</strong><small>{t.navMeetings}</small></span><ArrowUpRight size={17} /></Link>
      <Link href="/dashboard/tasks?filter=open" className="home-stat-card"><span className="home-stat-icon tone-cyan"><ListTodo size={19} /></span><span><strong>{openTaskCount}</strong><small>{t.homeOpenTasks}</small></span><ArrowUpRight size={17} /></Link>
      <Link href="/dashboard/tasks?filter=overdue" className="home-stat-card" data-alert={overdueCount > 0 || undefined}><span className="home-stat-icon tone-orange"><Target size={19} /></span><span><strong>{overdueCount}</strong><small>{t.homeOverdue}</small></span><ArrowUpRight size={17} /></Link>
      <Link href="/dashboard/tasks?filter=done" className="home-stat-card"><span className="home-stat-icon tone-teal"><Check size={19} /></span><span><strong>{doneTaskCount}</strong><small>{t.homeDoneWeek}</small></span><ArrowUpRight size={17} /></Link>
    </section>
    <div className="home-content-grid">
      <section className="home-panel home-week-panel"><div className="home-section-heading"><div><span className="home-kicker">{t.homeThisWeek}</span><h2>{t.usageHeading}</h2><p className="home-usage-sub">{t.usageSub}</p></div><Link href="/dashboard/analytics" aria-label={t.homeSeeAnalytics}><ArrowUpRight size={18} /></Link></div>
        <div className="home-week-summary"><strong>{weeklyMinutes}<small> {t.minutes}</small></strong><span>{t.homeAudioProcessed}</span><span className="home-week-tasks"><Check size={15} />{weekTasks} {t.homeTasksCompleted}</span></div>
        {weekMeetings.length ? <div className="home-chart" aria-label={`${weeklyMinutes} ${t.minutes}`} role="img">{days.map((d) => <div className="home-chart-day" key={d.key}><div className="home-chart-track"><i style={{ height: `${d.seconds ? Math.max(7, d.seconds / maxSeconds * 100) : 3}%` }} /></div><span>{d.label}</span></div>)}</div> : <div className="home-usage-empty">{t.usageEmpty}</div>}
      </section>
      <section className="home-panel home-tasks-panel"><div className="home-section-heading"><div><span className="home-kicker">{t.homeNextUp}</span><h2>{t.navTasks}</h2></div><Link href="/dashboard/tasks" className="home-text-link">{t.homeViewAll}<ArrowUpRight size={15} /></Link></div>
        {upcomingTasks.length ? <ul className="home-task-list">{upcomingTasks.map((task) => <li key={task.id}><span className="home-task-check" /><span className="home-task-body"><strong><TranslatedTaskTitle id={task.id} title={applySpeakerNames(task.title, task.meeting.speakerNames as Record<string, string> | null, lang)} /></strong><small><Link href={`/dashboard/meetings/${task.meeting.id}`}>{displayTitle(task.meeting.title, task.meeting.recordedAt ?? task.meeting.createdAt, lang, timeZone)}</Link>{task.owner ? ` · ${task.owner}` : ""}</small></span><span className="home-task-due">{task.dueDate ? formatDate(task.dueDate, locale, "UTC", { day: "numeric", month: "short" }) : t.noDue}</span></li>)}</ul> : <div className="home-empty"><CalendarDays size={23} /><p>{t.homeNoTasks}</p></div>}
      </section>
      <section className="home-panel home-recordings-panel"><div className="home-section-heading"><div><span className="home-kicker">{t.homeRecentlyCaptured}</span><h2>{t.navMeetings}</h2></div><Link href="/dashboard/meetings" className="home-text-link">{t.homeViewAll}<ArrowUpRight size={15} /></Link></div>
        <TaskTranslationControl taskIds={[...new Set([...upcomingTasks.map((task) => task.id), ...recentMeetings.flatMap((meeting) => meeting.tasks.map((task) => task.id))])]} autoTranslate copy={{ translate: t.translatePreferred, translating: t.translating, showTranslation: t.showRu, showOriginal: t.showOriginal, failed: t.translationFailed, providerAuth: t.translationProviderAuth, retry: t.tryAgain }} />
        {recentMeetings.length ? <div className="home-recording-list">{recentMeetings.map((meeting) => { const date = meeting.recordedAt ?? meeting.createdAt; const names = meeting.speakerNames && typeof meeting.speakerNames === "object" && !Array.isArray(meeting.speakerNames) ? Object.values(meeting.speakerNames as Record<string, string>).filter(Boolean) : []; return <article className="home-recording-card" key={meeting.id}>
          <Link href={`/dashboard/meetings/${meeting.id}`} className="home-recording-cover" aria-label={t.homeOpenRecording}><AudioLines size={23} /><span className="cover-wave" /></Link>
          <div className="home-recording-main"><div className="home-recording-heading"><div><span className="home-kicker">{formatDate(date, locale, timeZone, { day: "numeric", month: "short", year: "numeric" })} · {formatTime(date, locale, timeZone)}</span><h3><Link href={`/dashboard/meetings/${meeting.id}`}>{displayTitle(meeting.title, date, lang, timeZone)}</Link></h3></div><span className={`home-status ${meeting.status.toLowerCase()}`}>{meeting.status === "DONE" ? t.statusDone : meeting.status === "ERROR" ? t.statusError : t.statusProcessing}</span></div>
            {meeting.summary ? <><p className="home-recording-summary">{applySpeakerNames(meeting.summary, meeting.speakerNames as Record<string, string> | null, lang)}</p><details className="home-summary-details"><summary>{t.summary}<span>{t.homeExpand}</span></summary><p className="home-full-summary">{applySpeakerNames(meeting.summary, meeting.speakerNames as Record<string, string> | null, lang)}</p></details></> : <p className="home-recording-summary">{t.dashListNoSummary}</p>}
            <div className="home-recording-meta"><span><Clock3 size={14} />{formatDuration(meeting.durationSec) ?? "—"}</span><span className="home-participant-stack" aria-label={t.homeParticipants}>{names.slice(0, 3).map((name, i) => <i key={`${name}-${i}`} title={name}>{name.slice(0, 1).toUpperCase()}</i>)}<small>{names.length ? names.join(", ") : t.homeParticipantsPending}</small></span>{meeting.tags.slice(0, 2).map((tag) => <span className="home-tag" key={tag}>{tag}</span>)}</div>
            {!meeting.audioDeletedAt && <AudioPlayer src="" meetingId={meeting.id} durationSec={meeting.durationSec} label={t.audioPlayback} copy={playerCopy} waveformEnabled={false} />}
            {!!meeting.decisions.length && <details className="home-summary-details"><summary>{t.homeDecisions} <span>{meeting.decisions.length}</span></summary><ul>{meeting.decisions.map((decision, i) => <li key={`${i}-${decision}`}>{decision}</li>)}</ul></details>}
            {!!meeting.openQuestions.length && <details className="home-summary-details"><summary>{t.mdOpenQuestions} <span>{meeting.openQuestions.length}</span></summary><ul>{meeting.openQuestions.map((question, i) => <li key={`${i}-${question}`}>{question}</li>)}</ul></details>}
            {meeting.tasks.length > 0 && <details className="home-summary-details"><summary>{t.homeTasks} <span>{meeting.tasks.length}</span></summary><ul>{meeting.tasks.map((task) => <li key={task.id}><span><TranslatedTaskTitle id={task.id} title={task.title} /></span>{task.owner ? ` · ${task.owner}` : ""}{task.dueDate ? ` · ${formatDate(task.dueDate, locale, "UTC", { day: "numeric", month: "short" })}` : ""}{task.done ? ` · ${t.statusDone}` : ""}</li>)}</ul></details>}
            <div className="home-recording-actions"><Link href={`/dashboard/meetings/${meeting.id}`}>{t.homeOpenRecording}<ArrowUpRight size={15} /></Link>{summaryText(meeting) && <CopyButton text={summaryText(meeting)} label={t.copy} done={t.mdCopied} />}</div>
          </div>
        </article>; })}</div> : <div className="home-empty"><AudioLines size={24} /><p>{t.dashListEmptyHint}</p><Link href="/dashboard/new">{t.newMeeting}<ArrowUpRight size={15} /></Link></div>}
      </section>
      <section className="home-panel home-calendar-panel"><div className="home-section-heading"><div><span className="home-kicker">{t.homePlan}</span><h2>{t.navCalendar}</h2></div><Link href="/dashboard/calendar" aria-label={t.homeViewCalendar}><ArrowUpRight size={18} /></Link></div><Link href="/dashboard/calendar" className="home-calendar-link"><CalendarDays size={22} /><span><strong>{formatDate(new Date(`${today}T12:00:00.000Z`), locale, "UTC", { weekday: "long", day: "numeric", month: "long" })}</strong><small>{t.homeCalendarHint}</small></span><ArrowUpRight size={17} /></Link><div className="home-mini-calendar">{days.map((day) => { const meetingsOnDay = weekMeetings.filter((meeting) => dateKeyInTimeZone(meeting.createdAt, timeZone) === day.key).length; const tasksOnDay = upcomingTasks.filter((task) => task.dueDate && task.dueDate.toISOString().slice(0, 10) === day.key).length; const date = new Date(`${day.key}T12:00:00.000Z`); return <Link key={day.key} href="/dashboard/calendar" className={day.key === today ? "is-today" : ""} aria-label={`${formatDate(date, locale, "UTC", { weekday: "long", day: "numeric", month: "long" })}${meetingsOnDay + tasksOnDay ? ` · ${meetingsOnDay + tasksOnDay}` : ""}`}><span>{day.label.slice(0, 2)}</span><strong>{date.getUTCDate()}</strong><i data-active={meetingsOnDay + tasksOnDay > 0 || undefined} /></Link>; })}</div><Link href="/dashboard/assistant" className="home-ai-link"><span className="home-ai-icon"><Sparkles size={19} /></span><span><strong>MoleSkill AI</strong><small>{t.homeAiHint}</small></span><ArrowUpRight size={17} /></Link></section>
    </div>
  </div>;
}
