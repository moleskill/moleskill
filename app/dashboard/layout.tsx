import { Shortcuts } from "@/components/shortcuts";
import { requireContext } from "@/lib/context";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n";
import { DashNav } from "@/components/dash-nav";
import { TzCookie } from "@/components/tz-cookie";
import { WorkspaceSwitcher } from "@/components/workspace-switcher";
import { ToastProvider } from "@/components/ui/toast";
import { Logo } from "@/components/logo";
import { LogoutButton } from "@/components/logout-button";
import { DismissMenus } from "@/components/ui/dismiss-menus";
import styles from "./dashboard.module.css";
import { isProfileComplete } from "@/lib/profile";
import { TaskTranslationProvider } from "@/components/tasks/translation-provider";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [ctx, { t, lang }] = await Promise.all([requireContext(), getT()]);
  if (!isProfileComplete(ctx.user)) redirect("/onboarding");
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
          { href: "/dashboard/profile", label: t.navSettings, icon: "settings" },
        ]} />
        <details className="sidebar-user"><summary aria-label={ctx.user.email}>{ctx.user.avatarPath ? <Image className="sidebar-user-avatar" src="/api/profile/avatar" alt="" width={36} height={36} unoptimized /> : <span className="sidebar-user-avatar" aria-hidden="true">{(ctx.user.firstName?.[0] ?? ctx.user.email[0] ?? "M").toUpperCase()}</span>}</summary><div className="sidebar-account-menu"><span className="rail-account-email">{ctx.user.email}</span><Link className="rail-account-profile" href="/dashboard/profile">{t.profileMenu}</Link><LogoutButton label={t.logout} /></div></details>
      </aside>
      <main className="dashboard-content"><TaskTranslationProvider key={`task-translations:${ctx.user.id}:${ctx.workspace.id}:${ctx.user.preferredLanguage}`} storageKey={`task-translations:${ctx.user.id}:${ctx.workspace.id}:${ctx.user.preferredLanguage}`}>{children}</TaskTranslationProvider></main>
    </div>
  </div></ToastProvider>;
}
