import { getRequestConfig } from "next-intl/server";
import { hasLocale } from "next-intl";
import { cookies } from "next/headers";
import { getUser } from "@/lib/auth";
import { routing } from "./routing";
import type { Lang } from "@/lib/languages";

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  let locale: Lang;
  if (hasLocale(routing.locales, requested)) locale = requested as Lang;
  else {
    const cookie = (await cookies()).get("lang")?.value;
    const profile = await getUser();
    locale = profile?.lang === "en" ? "en" : profile?.lang === "ru" ? "ru" : cookie === "en" ? "en" : "ru";
  }
  return { locale, messages: (await import(`../messages/${locale}.json`)).default };
});
