import type { Lang } from "@/lib/i18n-types";
import { LANGUAGE_INFO } from "@/lib/languages";

export const intlLocale = (lang: Lang) => LANGUAGE_INFO[lang].intl;
