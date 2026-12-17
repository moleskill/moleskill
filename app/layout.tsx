import "./globals.css";
import "@fontsource-variable/onest/wght.css";
import "@fontsource-variable/literata/wght.css";
import type { Metadata, Viewport } from "next";

const META = {
  ru: { title: "MoleSkill — краткое резюме встречи за минуту", description: "Загрузите запись встречи и получите резюме, решения и задачи со сроками." },
  en: { title: "MoleSkill — meeting minutes in a minute", description: "Upload a meeting recording and get a summary, decisions and action items with due dates." },
} as const;

export const metadata: Metadata = { ...META.ru };

export const viewport: Viewport = {
  themeColor: "#f6f7fb",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body className="min-h-dvh bg-bg font-sans text-fg antialiased">{children}</body>
    </html>
  );
}
