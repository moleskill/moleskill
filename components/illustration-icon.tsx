import { AudioLines, BadgeCheck, ClipboardCheck, Timer } from "lucide-react";

type IllustrationSlug = "collaborate" | "audit-checklist" | "hourglass" | "dashboard";

const icons = {
  collaborate: AudioLines,
  "audit-checklist": ClipboardCheck,
  hourglass: Timer,
  dashboard: BadgeCheck,
} as const;

/** A lightweight, colorful dashboard icon with a pastel tile for its category. */
export function IllustrationIcon({ slug }: { slug: IllustrationSlug }) {
  const Icon = icons[slug];
  return <span className={`home-stat-icon home-stat-icon-${slug}`} aria-hidden="true">
    <Icon size={24} strokeWidth={2.1} />
    <i />
  </span>;
}
