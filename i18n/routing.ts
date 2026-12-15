import { defineRouting } from "next-intl/routing";
import type { Lang } from "@/lib/languages";

export const routing = defineRouting({
  locales: ["ru", "en"] satisfies Lang[],
  defaultLocale: "ru",
  localePrefix: "never",
  localeDetection: true,
  localeCookie: { name: "lang", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" },
});
