"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import { CalendarDays, CheckCheck, Clock3, ListTodo } from "lucide-react";
import type { IllustrationDefinition, IllustrationViewerProps } from "@hit-ui/illustration-engine";

type IllustrationSlug = "collaborate" | "audit-checklist" | "hourglass" | "dashboard";
const colors: Record<IllustrationSlug, string> = {
  collaborate: "#7957e8",
  "audit-checklist": "#35a6bd",
  hourglass: "#e39145",
  dashboard: "#31a77f",
};
const Fallbacks = { collaborate: CalendarDays, "audit-checklist": ListTodo, hourglass: Clock3, dashboard: CheckCheck };

export function IllustrationIcon({ slug }: { slug: IllustrationSlug }) {
  const container = useRef<HTMLSpanElement>(null);
  const [definition, setDefinition] = useState<IllustrationDefinition | null>(null);
  const [Viewer, setViewer] = useState<ComponentType<IllustrationViewerProps> | null>(null);

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let cancelled = false;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      void Promise.all([import("@hit-ui/illustration-engine"), import("@hit-ui/illustrations")]).then(([engine, registry]) => {
        if (cancelled) return;
        setDefinition(registry.getIllustrationBySlug(slug)?.component ?? null);
        setViewer(() => engine.IllustrationViewer);
      }).catch(() => undefined);
    }, { rootMargin: "160px" });
    observer.observe(element);
    return () => { cancelled = true; observer.disconnect(); };
  }, [slug]);

  const Fallback = Fallbacks[slug];
  return <span ref={container} className="home-stat-icon-3d" aria-hidden="true">
    {Viewer && definition ? <Viewer illustration={definition} style="brand" brandColor={colors[slug]} background="transparent" intro="none" interactive={false} autoRotate={false} reducedMotion="auto" label={`${slug} 3D icon`} fallback={<Fallback size={25} strokeWidth={1.8} />} containerStyle={{ width: "100%", height: "100%", overflow: "hidden" }} /> : <Fallback size={25} strokeWidth={1.8} />}
  </span>;
}
