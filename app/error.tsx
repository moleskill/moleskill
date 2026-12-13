"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Copy = { title: string; body: string; retry: string; home: string };

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const [copy, setCopy] = useState<Copy | null>(null);
  useEffect(() => {
    const locale = document.documentElement.lang.toLowerCase().startsWith("en") ? "en" : "ru";
    void (locale === "en" ? import("@/messages/en.json") : import("@/messages/ru.json")).then((mod) => {
      const t = mod.default.ui;
      setCopy({ title: t.errorTitle, body: t.errorBody, retry: t.tryAgain, home: t.goHome });
    });
  }, []);
  return <main className="global-state"><section className="app-empty-state" role="alert"><h1>{copy?.title ?? "MoleSkill"}</h1><p>{copy?.body}</p><div className="flex flex-wrap justify-center gap-2"><button className="btn btn-primary" onClick={reset}>{copy?.retry}</button><Link className="btn btn-ghost" href="/">{copy?.home}</Link></div></section></main>;
}
