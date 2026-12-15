export const LANGUAGES = ["ru", "en", "fr", "de", "tr", "es"] as const;
export type TranslationLanguage = (typeof LANGUAGES)[number];
export type Lang = "ru" | "en";

export const LANGUAGE_INFO: Record<TranslationLanguage, { english: string; native: string; llm: string; intl: string; recording: string }> = {
  ru: { english: "Russian", native: "Русский", llm: "Russian", intl: "ru-RU", recording: "Запись" },
  en: { english: "English", native: "English", llm: "English", intl: "en-US", recording: "Recording" },
  fr: { english: "French", native: "Français", llm: "French", intl: "fr-FR", recording: "Enregistrement" },
  de: { english: "German", native: "Deutsch", llm: "German", intl: "de-DE", recording: "Aufnahme" },
  tr: { english: "Turkish", native: "Türkçe", llm: "Turkish", intl: "tr-TR", recording: "Kayıt" },
  es: { english: "Spanish", native: "Español", llm: "Spanish", intl: "es-ES", recording: "Grabación" },
};

export function isLang(value: unknown): value is TranslationLanguage {
  return typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);
}

export function asLang(value: unknown): Lang {
  return value === "en" ? "en" : "ru";
}

export function asTranslationLanguage(value: unknown): TranslationLanguage {
  return isLang(value) ? value : "ru";
}
