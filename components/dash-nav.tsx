"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { AudioLines, CalendarDays, ChartNoAxesCombined, CheckSquare2, House, Settings2, Sparkles, type LucideIcon } from "lucide-react";

type IconName = "home" | "meetings" | "tasks" | "calendar" | "analytics" | "assistant" | "settings";
type Item = { href: string; label: string; icon: IconName; count?: number };
const ICONS: Record<IconName, LucideIcon> = { home: House, meetings: AudioLines, tasks: CheckSquare2, calendar: CalendarDays, analytics: ChartNoAxesCombined, assistant: Sparkles, settings: Settings2 };
export function DashNav({ label, items }: { label: string; items: Item[] }) {
  const pathname = usePathname();
  return <nav className="dash-rail" aria-label={label}>
    {items.map((item) => {
      const Icon = ICONS[item.icon];
      const active = item.href === "/dashboard" ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
      return <Link key={item.href} href={item.href} className={`dash-rail-link${active ? " is-active" : ""}`} aria-label={item.label} aria-current={active ? "page" : undefined} data-tooltip={item.label}>
        <span className="dash-rail-icon"><Icon size={23} strokeWidth={1.8} aria-hidden="true" /></span>
        {item.count ? <span className="dash-rail-count">{item.count > 99 ? "99+" : item.count}</span> : null}
      </Link>;
    })}
  </nav>;
}
