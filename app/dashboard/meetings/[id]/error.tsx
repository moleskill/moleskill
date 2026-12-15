"use client";
import { useEffect, useState } from "react";
import { ErrorState, type ErrorCopy } from "@/components/ui/error-state";

const copyFor = async (locale: string): Promise<ErrorCopy> => {
  const messages = locale === "en" ? (await import("@/messages/en.json")).default : (await import("@/messages/ru.json")).default;
  return { title: messages.meetingDetail.mdPageError, body: messages.ui.errorBody, retry: messages.meetingDetail.mdRetryPage, home: messages.ui.goHome, offlineTitle: messages.ui.offlineTitle, offlineBody: messages.ui.offlineBody, checkConnection: messages.ui.checkConnection };
};

export default function MeetingError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const [copy, setCopy] = useState<ErrorCopy | null>(null);
  useEffect(() => { const locale = document.querySelector<HTMLElement>("[data-app-locale]")?.dataset.appLocale ?? document.documentElement.lang; void copyFor(locale.startsWith("en") ? "en" : "ru").then(setCopy); }, []);
  const fallback: ErrorCopy = { title: "Не удалось открыть встречу", body: "Попробуйте ещё раз. Ваши данные не изменились.", retry: "Повторить", home: "На главную", offlineTitle: "Нет подключения к интернету", offlineBody: "Проверьте Wi-Fi или мобильную сеть и попробуйте ещё раз.", checkConnection: "Проверить снова" };
  return <ErrorState copy={copy ?? fallback} retry={retry} embedded />;
}
