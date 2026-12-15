import Link from "next/link";
import { ArrowUpRight, AudioLines, Check, Clock3 } from "lucide-react";
import { requireContext } from "@/lib/context";
import { getT } from "@/lib/i18n";
import { getToday, getUserTz } from "@/lib/today";
import { intlLocale } from "@/lib/locale";
import { dateKeyInTimeZone, startOfDayInTimeZone } from "@/lib/timezone";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/ui/app-components";

export default async function AnalyticsPage() {
  const [ctx, { t, lang }, today, timeZone] = await Promise.all([requireContext(), getT(), getToday(), getUserTz()]);
  const locale = intlLocale(lang);
  const fromDate = new Date(`${today}T12:00:00.000Z`); fromDate.setUTCDate(fromDate.getUTCDate() - 29);
  const fromKey = fromDate.toISOString().slice(0, 10);
  const from = startOfDayInTimeZone(fromKey, timeZone);
  const [meetings, completedTasks, totalMeetings, openTasks] = await Promise.all([
    prisma.meeting.findMany({ where: { workspaceId: ctx.workspace.id, createdAt: { gte: from } }, select: { createdAt: true, durationSec: true } }),
    prisma.task.count({ where: { workspaceId: ctx.workspace.id, done: true, updatedAt: { gte: from } } }),
    prisma.meeting.count({ where: { workspaceId: ctx.workspace.id } }),
    prisma.task.count({ where: { workspaceId: ctx.workspace.id, done: false } }),
  ]);
  const grouped = new Map<string, { count: number; seconds: number }>();
  for (const meeting of meetings) { const key = dateKeyInTimeZone(meeting.createdAt, timeZone); const current = grouped.get(key) ?? { count: 0, seconds: 0 }; current.count += 1; current.seconds += meeting.durationSec ?? 0; grouped.set(key, current); }
  const bars = Array.from({ length: 30 }, (_, index) => { const d = new Date(`${fromKey}T12:00:00.000Z`); d.setUTCDate(d.getUTCDate() + index); const key = d.toISOString().slice(0, 10); return { key, date: new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" }).format(d), ...(grouped.get(key) ?? { count: 0, seconds: 0 }) }; });
  const max = Math.max(1, ...bars.map((x) => x.count));
  const duration = meetings.reduce((sum, row) => sum + (row.durationSec ?? 0), 0);
  const activeDays = bars.filter((x) => x.count > 0).length;
  const average = meetings.length ? Math.round(duration / meetings.length / 60) : 0;
  return <div className="analytics-page">
    <PageHeader title={t.analyticsTitle} subtitle={t.analyticsSub} action={<span className="analytics-period"><Clock3 size={15} />{t.analyticsLast30}</span>} />
    <section className="analytics-kpis">
      <article className="analytics-kpi"><span className="home-stat-icon tone-violet"><AudioLines size={19} /></span><div><strong>{meetings.length}</strong><small>{t.analyticsRecordings}</small><span>{t.analyticsAllTime}: {totalMeetings}</span></div></article>
      <article className="analytics-kpi"><span className="home-stat-icon tone-cyan"><Clock3 size={19} /></span><div><strong>{Math.ceil(duration / 60)}</strong><small>{t.analyticsMinutes}</small><span>{average} {t.minutes} / {lang === "ru" ? "в среднем на встречу" : "average per meeting"}</span></div></article>
      <article className="analytics-kpi"><span className="home-stat-icon tone-teal"><Check size={19} /></span><div><strong>{completedTasks}</strong><small>{t.analyticsTasks}</small><span>{openTasks} {t.homeOpenTasks.toLowerCase()}</span></div></article>
    </section>
    <section className="home-panel analytics-chart-panel"><div className="home-section-heading"><div><span className="home-kicker">{t.analyticsLast30}</span><h2>{t.homeActivity}</h2></div><span className="analytics-active-days">{activeDays} {lang === "ru" ? "активных дней" : "active days"}</span></div>
      {meetings.length ? <div className="analytics-chart" role="img" aria-label={`${meetings.length} ${t.analyticsRecordings}`}>{bars.map((bar) => <div key={bar.key} className="analytics-day" title={`${bar.date}: ${bar.count} · ${Math.ceil(bar.seconds / 60)} ${t.minutes}`}><i style={{ height: `${bar.count ? Math.max(4, bar.count / max * 100) : 2}%` }} /><span>{bar.date}</span></div>)}</div> : <div className="home-empty"><AudioLines size={24} /><p>{t.analyticsNoData}</p></div>}
    </section>
    <section className="analytics-bottom"><div className="home-panel analytics-insight"><span className="home-kicker">{t.homeNextUp}</span><h2>{t.homeOpenTasks}</h2><strong>{openTasks}</strong><p>{lang === "ru" ? "Задач ожидают следующего шага" : "Tasks waiting for a next step"}</p><Link href="/dashboard/tasks">{t.homeViewAll}<ArrowUpRight size={15} /></Link></div><div className="home-panel analytics-insight analytics-insight-violet"><span className="home-kicker">{t.homeRecentlyCaptured}</span><h2>{t.analyticsRecordings}</h2><strong>{meetings.length}</strong><p>{lang === "ru" ? "Новых встреч за последние 30 дней" : "New meetings in the last 30 days"}</p><Link href="/dashboard/meetings">{t.homeViewAll}<ArrowUpRight size={15} /></Link></div></section>
  </div>;
}
