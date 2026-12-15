import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { hasLocale } from "next-intl";
import { routing } from "@/i18n/routing";
import type { Metadata } from "next";
import type { Lang } from "@/lib/languages";

const metadataByLocale: Record<Lang, { title: string; description: string }> = {
  ru: { title: "MoleSkill — главное остаётся после встречи", description: "Сохраните суть разговора, решения и следующие шаги после каждой встречи." },
  en: { title: "MoleSkill — what matters stays after the meeting", description: "Keep the heart of the conversation, decisions and next steps after every meeting." },
};

export function generateStaticParams() { return routing.locales.map((locale) => ({ locale })); }
export const dynamic = "force-static";

export async function generateMetadata({ params }: { params: Promise<{ locale: Lang }> }): Promise<Metadata> {
  const { locale } = await params;
  return metadataByLocale[locale];
}

export default async function LocaleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return <NextIntlClientProvider locale={locale} messages={await getMessages()}>{children}</NextIntlClientProvider>;
}
