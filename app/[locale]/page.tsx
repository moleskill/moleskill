import { Link } from "@/i18n/navigation";
import NextLink from "next/link";
import { getT } from "@/lib/i18n";
import { SiteHeader } from "@/components/site-header";
import { LogoGlyph } from "@/components/logo";
import { setRequestLocale } from "next-intl/server";
import styles from "./home.module.css";
import type { Lang } from "@/lib/languages";
import { ArrowDown, ArrowDownRight, ArrowRight, AudioLines, Check, ListChecks, Search, UsersRound } from "lucide-react";

const FEATURE_ICONS = [ListChecks, AudioLines, Search, UsersRound];

export default async function Home({ params }: { params: Promise<{ locale: Lang }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { l } = await getT();
  const copy = l.copy;
  const features = [
    { title: copy.featureOne, body: copy.featureOneSub },
    { title: copy.featureTwo, body: copy.featureTwoSub },
    { title: copy.featureThree, body: copy.featureThreeSub },
    { title: copy.featureFour, body: copy.featureFourSub },
  ];

  return (
    <div className={styles.root}>
      <SiteHeader />
      <main>
        <section className="new-hero">
          <div className="hero-glow hero-glow-one" aria-hidden="true" />
          <div className="hero-glow hero-glow-two" aria-hidden="true" />
          <div className="new-hero-inner">
            <div className="new-hero-copy">
              <p className="new-eyebrow"><span />{copy.eyebrow}</p>
              <h1>{l.heroTitle}</h1>
              <p className="new-hero-description">{l.heroSub}</p>
              <div className="new-hero-actions"><NextLink href="/register" className="new-primary">{l.cta1}<ArrowRight size={18} /></NextLink><Link href="#how" className="new-secondary">{copy.howTitle}<ArrowDown size={16} /></Link></div>
              <div className="new-trust"><span><Check size={14} /></span>{copy.trust}</div>
              <p className="new-free-note"><AudioLines size={15} />{copy.freeMinutes}</p>
            </div>

            <div className="hero-visual" aria-hidden="true">
              <div className="visual-wash" />
              <div className="visual-orbit visual-orbit-one" />
              <div className="visual-orbit visual-orbit-two" />
              <svg className="visual-trail" viewBox="0 0 700 520" fill="none"><path d="M52 304C157 304 145 141 275 141S390 392 493 361 568 207 655 207"/><path d="M52 326C157 326 145 163 275 163S390 414 493 383 568 229 655 229"/><circle cx="52" cy="315" r="8"/><circle cx="275" cy="152" r="8"/><circle cx="493" cy="372" r="8"/><circle cx="655" cy="218" r="8"/></svg>
              <div className="visual-mark"><LogoGlyph /></div>
              <div className="visual-sound"><AudioLines size={24} strokeWidth={1.7} /></div>
              <div className="visual-check"><ListChecks size={24} strokeWidth={1.7} /></div>
              <i className="visual-glint" />
              <div className="visual-wave">{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ height: `${18 + ((i * 29 + 13) % 74)}%` }} />)}</div>
              <span className="visual-caption visual-caption-left">{locale === "ru" ? "РАЗГОВОР" : "CONVERSATION"}</span>
              <span className="visual-caption visual-caption-right">{locale === "ru" ? "ПРОДОЛЖЕНИЕ" : "WHAT'S NEXT"}</span>
            </div>
          </div>
          <div className="hero-bottom"><span>01</span><span>{locale === "ru" ? "ИЗ РАЗГОВОРА — В ПЛАН ДЕЙСТВИЙ" : "FROM CONVERSATION TO A CLEAR NEXT STEP"}</span><span className="hero-scroll-label">{locale === "ru" ? "ЛИСТАЙТЕ НИЖЕ" : "SCROLL TO EXPLORE"}<ArrowDownRight size={14} /></span></div>
        </section>

        <section className="outcomes-section section-shell" id="why">
          <div className="section-intro"><p className="section-kicker">{locale === "ru" ? "ПОСЛЕ ЗВОНКА" : "AFTER THE CALL"}</p><h2>{copy.whyTitle}</h2><p>{copy.whySub}</p></div>
          <div className="outcome-grid">
            {features.map((feature, i) => { const Icon = FEATURE_ICONS[i]!; return <article className={`outcome-card outcome-card-${i + 1}`} key={feature.title}><span className="outcome-number">0{i + 1}</span><span className="outcome-icon"><Icon size={21} strokeWidth={1.8} /></span><h3>{feature.title}</h3><p>{feature.body}</p><span className="outcome-arrow"><ArrowRight size={17} /></span></article>; })}
          </div>
        </section>

        <section className="new-process" id="how">
          <div className="section-shell process-shell"><div className="section-intro"><p className="section-kicker">{locale === "ru" ? "ТРИ ШАГА" : "THREE SIMPLE STEPS"}</p><h2>{copy.howTitle}</h2></div>
            <div className="new-process-grid">{l.steps.map((step, i) => <article className="new-process-step" key={step.t}><div className="process-index"><span>0{i + 1}</span><i /></div><h3>{step.t}</h3><p>{step.d}</p></article>)}</div>
          </div>
        </section>

        <section className="pricing-section section-shell" id="pricing">
          <div className="pricing-intro"><p className="section-kicker">{copy.pricingEyebrow}</p><h2>{copy.pricingTitle}</h2><p>{copy.pricingSub}</p></div>
          <div className="new-pricing-cards">
            <article className="new-pricing-card is-free"><span className="plan-label"><span />{copy.pricingNow}</span><h3>{copy.freePlan}</h3><p className="plan-amount">120 <small>{copy.minutesUnit}</small></p><p className="plan-description">{copy.freePlanSub}</p><NextLink href="/register" className="plan-action">{l.cta1}<ArrowRight size={17} /></NextLink></article>
            <article className="new-pricing-card is-next"><span className="plan-label">{copy.soon}</span><h3>{copy.nextPlan}</h3><p className="plan-amount plan-announced">{copy.toBeAnnounced}</p><p className="plan-description">{copy.nextPlanSub}</p><Link href="/pricing" className="plan-text-link">{copy.pricingDetails}<ArrowRight size={16} /></Link></article>
          </div>
        </section>

        <section className="faq-section section-shell" id="faq">
          <div className="faq-intro"><p className="section-kicker">{locale === "ru" ? "ЕЩЁ ПАРА ВОПРОСОВ" : "GOOD TO KNOW"}</p><h2>{l.faqTitle}</h2><p>{locale === "ru" ? "Коротко о записи, файлах и приватности." : "A few details about recordings, files and privacy."}</p></div>
          <div className="new-faq-list">{l.faq.map((item, i) => <details className="new-faq-item" key={item.q}><summary><span className="faq-index">0{i + 1}</span><span>{item.q}</span><i /></summary><p>{item.a}</p></details>)}</div>
        </section>

        <section className="closing-section"><div className="closing-orbit" aria-hidden="true" /><div className="closing-inner"><span className="closing-mark"><LogoGlyph /></span><p className="section-kicker">{copy.eyebrow}</p><h2>{copy.ctaTitle}</h2><p>{copy.ctaSub}</p><NextLink href="/register" className="new-primary">{l.cta1}<ArrowRight size={18} /></NextLink></div></section>
      </main>
      <footer className="new-footer"><Link href="/" className="footer-brand"><span><LogoGlyph /></span>MoleSkill</Link><span>© {new Date().getFullYear()} MoleSkill · {l.footer}</span><div><Link href="/terms">{locale === "ru" ? "Условия использования" : "Terms of use"}</Link><Link href="/pricing">{locale === "ru" ? "Тарифы" : "Pricing"}</Link></div></footer>
    </div>
  );
}
