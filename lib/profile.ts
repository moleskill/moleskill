import type { SessionUser } from "@/lib/session";
import { asTranslationLanguage, type TranslationLanguage } from "@/lib/languages";

export type ProfileLanguage = TranslationLanguage;

export function isProfileComplete(user: Pick<SessionUser, "firstName" | "lastName" | "jobTitle">) {
  return Boolean(user.firstName?.trim() && user.lastName?.trim() && user.jobTitle?.trim());
}

export function profileLanguage(value: string): ProfileLanguage {
  return asTranslationLanguage(value);
}
