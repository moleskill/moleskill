"use client";

import { useEffect, useState } from "react";
import { ErrorState, type ErrorCopy } from "@/components/ui/error-state";

export default function GlobalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const [copy, setCopy] = useState<ErrorCopy | null>(null);
  useEffect(() => {
    const locale = document.documentElement.lang.toLowerCase().startsWith("en") ? "en" : "ru";
    void (locale === "en" ? import("@/messages/en.json") : import("@/messages/ru.json")).then((mod) => {
      const t = mod.default.ui;
      setCopy({ title: t.errorTitle, body: t.errorBody, retry: t.tryAgain, home: t.goHome, offlineTitle: t.offlineTitle, offlineBody: t.offlineBody, checkConnection: t.checkConnection });
    });
  }, []);
  const fallback: ErrorCopy = { title: "Не удалось загрузить страницу", body: "Попробуйте ещё раз. Ваши данные не изменились.", retry: "Повторить", home: "На главную", offlineTitle: "Нет подключения к интернету", offlineBody: "Проверьте Wi-Fi или мобильную сеть и попробуйте ещё раз.", checkConnection: "Проверить снова" };
  return <ErrorState copy={copy ?? fallback} retry={retry} />;
}
