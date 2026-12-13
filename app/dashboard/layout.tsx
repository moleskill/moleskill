import { Shortcuts } from "@/components/shortcuts";
import { requireContext } from "@/lib/context";
import Link from "next/link";
import { getT } from "@/lib/i18n";
import { DashNav } from "@/components/dash-nav";
import { TzCookie } from "@/components/tz-cookie";
import { WorkspaceSwitcher } from "@/components/workspace-switcher";
import { ToastProvider } from "@/components/ui/toast";
import { prisma } from "@/lib/prisma";
import { Logo } from "@/components/logo";
import { LangSwitch } from "@/components/lang-switch";
import { LogoutButton } from "@/components/logout-button";
import { fluentEmoji } from "@/lib/fluent-emoji";
import { DismissMenus } from "@/components/ui/dismiss-menus";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ctx = await requireContext();
  const { t, lang } = await getT();
  const recordingCount = await prisma.meeting.count({ where: { workspaceId: ctx.workspace.id } });
  const shared = !ctx.workspace.personal;
  const privacy = shared
    ? (lang === "ru" ? `Записи видны только участникам «${ctx.workspace.name}»` : `Recordings are visible only to members of “${ctx.workspace.name}”`)
    : (lang === "ru" ? "Ваши записи доступны только вам" : "Your recordings are private to you");
  return (
    <ToastProvider><div className="dashboard-shell min-h-dvh" data-app-locale={lang}>
      <Shortcuts /><DismissMenus />
      <TzCookie />
      <div className="dashboard-frame">
        <aside className="dashboard-sidebar">
          <LinkBrand />
          <WorkspaceSwitcher
            items={ctx.memberships.map((m) => m.workspace)} currentId={ctx.workspace.id}
            label={t.wsSwitch} personalLabel={t.wsPersonal} roleLabel={`${t.wsYourRole}: ${t[`role${ctx.role}`].toLowerCase()}`}
          />
          <DashNav label={t.navLabel} items={[
            { href: "/dashboard", label: t.navMeetings, icon: "meetings", count: recordingCount },
            { href: "/dashboard/tasks", label: t.navTasks, icon: "tasks" },
            { href: "/dashboard/calendar", label: t.navCalendar, icon: "calendar" },
            { href: "/dashboard/assistant", label: t.navAssistant, icon: "assistant" },
            { href: "/dashboard/ask", label: t.navAsk, icon: "ask" },
            { href: "/dashboard/workspace", label: t.navTeam, icon: "team" },
          ]} />
          <img className="sidebar-sparkles" src={fluentEmoji.menu} alt="" width="72" height="72"/><div className="sidebar-privacy"><img src={fluentEmoji.privacy} alt="" width="28" height="28"/><span>{privacy}</span></div>
          <details className="sidebar-user"><summary><span className="sidebar-user-avatar" aria-hidden="true">{ctx.user.email.slice(0, 1).toUpperCase()}</span><span className="sidebar-user-email" title={ctx.user.email}>{ctx.user.email}</span><span aria-hidden>⌄</span></summary><div className="sidebar-account-menu"><LangSwitch lang={lang} label={t.language}/><LogoutButton label={t.logout}/></div></details>
        </aside>
        <main className="dashboard-content">{children}</main>
      </div>
    </div></ToastProvider>
  );
}

function LinkBrand() { return <Link className="dashboard-brand" href="/dashboard"><Logo/></Link>; }
