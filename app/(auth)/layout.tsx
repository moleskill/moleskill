import { SiteHeader } from "@/components/site-header";
import { getT } from "@/lib/i18n";
import { LogoGlyph } from "@/components/logo";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t, lang } = await getT();
  return (
    <>
      <SiteHeader variant="auth" />
      <main className="auth-page mx-auto flex w-full max-w-6xl flex-col items-center px-4 py-8 sm:min-h-[calc(100dvh-3.5rem)] sm:justify-center sm:px-8 sm:py-12">
        <div className="auth-stage w-full">
          <aside className="auth-story" aria-label={lang === "ru" ? "О MoleSkill" : "About MoleSkill"}>
            <div className="auth-story-top">
              <span className="auth-story-mark" aria-hidden="true"><LogoGlyph /></span>
              <span>MOLESKILL / {lang === "ru" ? "ПОСЛЕ ВСТРЕЧИ" : "AFTER THE MEETING"}</span>
            </div>
            <div className="auth-story-copy">
              <p className="auth-story-kicker">{lang === "ru" ? "ВАЖНОЕ НЕ ТЕРЯЕТСЯ" : "KEEP THE IMPORTANT PART"}</p>
              <h1>{lang === "ru" ? "Встречи заканчиваются. Главное — остаётся." : "Meetings end. What matters stays."}</h1>
              <p>{lang === "ru" ? "Суть разговора, решения и следующие шаги команды — в одном месте." : "The heart of the conversation, decisions and team next steps, together."}</p>
            </div>
            <div className="auth-art" aria-hidden="true">
              <span className="auth-art-orbit auth-art-orbit-one" />
              <span className="auth-art-orbit auth-art-orbit-two" />
              <svg className="auth-art-path" viewBox="0 0 500 300" fill="none"><path d="M25 203C110 203 105 75 205 75S300 247 374 225 425 116 476 116"/><path d="M25 220C110 220 105 92 205 92S300 264 374 242 425 133 476 133"/><circle cx="25" cy="211" r="6"/><circle cx="205" cy="83" r="6"/><circle cx="374" cy="234" r="6"/><circle cx="476" cy="124" r="6"/></svg>
              <span className="auth-art-mark"><LogoGlyph /></span>
              <span className="auth-art-node auth-art-node-one" />
              <span className="auth-art-node auth-art-node-two" />
              <span className="auth-art-node auth-art-node-three" />
              <span className="auth-art-wave">{Array.from({ length: 25 }, (_, i) => <i key={i} style={{ height: `${18 + ((i * 37 + 11) % 72)}%` }} />)}</span>
            </div>
            <p className="auth-story-foot">{lang === "ru" ? "ВАШИ РАЗГОВОРЫ. ВАШИ РЕШЕНИЯ." : "YOUR CONVERSATIONS. YOUR DECISIONS."}</p>
          </aside>
          <div className="auth-form-column">
          <section className="auth-card">{children}</section>
          <p className="mt-5 text-center text-xs text-muted">{t.authTagline}</p>
          </div>
        </div>
      </main>
    </>
  );
}
