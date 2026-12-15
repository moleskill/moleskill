import { Shortcuts } from "@/components/shortcuts";
import { requireContext } from "@/lib/context";
import Link from "next/link";
import { getT } from "@/lib/i18n";
import { DashNav } from "@/components/dash-nav";
import { TzCookie } from "@/components/tz-cookie";
import { WorkspaceSwitcher } from "@/components/workspace-switcher";
import { ToastProvider } from "@/components/ui/toast";
import { Logo } from "@/components/logo";
import { LogoutButton } from "@/components/logout-button";
import { DismissMenus } from "@/components/ui/dismiss-menus";
import styles from "./dashboard.module.css";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [ctx, { t, lang }] = await Promise.all([requireContext(), getT()]);
  const recordingCount = await import("@/lib/prisma").then(({ prisma }) => prisma.meeting.count({ where: { workspaceId: ctx.workspace.id } }));
  return <ToastProvider><div className={`dashboard-shell min-h-dvh ${styles.root}`} data-app-locale={lang}>
    <Shortcuts /><DismissMenus /><TzCookie />
    <div className="dashboard-frame">
      <aside className="dashboard-sidebar">
        <Link className="dashboard-brand" href="/dashboard" aria-label="MoleSkill"><Logo /></Link>
        <WorkspaceSwitcher items={ctx.memberships.map((m) => m.workspace)} currentId={ctx.workspace.id} label={t.wsSwitch} personalLabel={t.wsPersonal} />
        <DashNav label={t.navLabel} items={[
          { href: "/dashboard", label: t.navHome, icon: "home" },
          { href: "/dashboard/meetings", label: t.navMeetings, icon: "meetings", count: recordingCount },
          { href: "/dashboard/tasks", label: t.navTasks, icon: "tasks" },
          { href: "/dashboard/calendar", label: t.navCalendar, icon: "calendar" },
          { href: "/dashboard/analytics", label: t.navAnalytics, icon: "analytics" },
          { href: "/dashboard/assistant", label: t.navAssistant, icon: "assistant" },
          { href: "/dashboard/workspace", label: t.navSettings, icon: "settings" },
        ]} />
        <details className="sidebar-user"><summary aria-label={ctx.user.email}><span className="sidebar-user-avatar" aria-hidden="true">{ctx.user.email.slice(0, 1).toUpperCase()}</span></summary><div className="sidebar-account-menu"><span className="rail-account-email">{ctx.user.email}</span><LogoutButton label={t.logout} /></div></details>
      </aside>
      <main className="dashboard-content">{children}</main>
    </div>
  </div></ToastProvider>;
}
