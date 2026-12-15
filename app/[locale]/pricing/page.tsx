import { Link } from "@/i18n/navigation";
import { getT } from "@/lib/i18n";
import { SiteHeader } from "@/components/site-header";
import { setRequestLocale } from "next-intl/server";
import styles from "../home.module.css";
import type { Lang } from "@/lib/languages";

export default async function Pricing({ params }: { params: Promise<{ locale: Lang }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { l, lang } = await getT();
  const c = l.copy;
  return <div className={styles.root}><SiteHeader /><main className="pricing-page">
    <Link href="/" className="pricing-back">← {lang === "ru" ? "На главную" : "Back to home"}</Link>
    <section className="pricing-page-intro"><p className="hero-eyebrow"><span aria-hidden="true" />{c.pricingEyebrow}</p><h1>{c.pricingPageTitle}</h1><p>{c.pricingPageSub}</p></section>
    <section className="pricing-page-grid" aria-label={c.pricingTitle}>
      <article className="pricing-card pricing-card-free"><span className="pricing-index">01 / {c.pricingNow}</span><h2>{c.freePlan}</h2><strong>120 <small>{c.minutesUnit}</small></strong><p>{c.freePlanSub}</p><Link href="/register" className="btn btn-primary">{l.cta1}</Link></article>
      <article className="pricing-card pricing-card-next"><span className="pricing-index">02 / {c.pricingLater}</span><h2>{c.nextPlan}</h2><strong>{c.toBeAnnounced}</strong><p>{c.nextPlanSub}</p></article>
    </section>
    <p className="pricing-footnote"><span aria-hidden="true">✓</span>{c.pricingFootnote}</p>
  </main><footer className="landing-footer"><div><Link href="/" className="footer-logo">MoleSkill</Link><Link href="/terms">{lang === "ru" ? "Условия использования" : "Terms of Use"}</Link></div><span>{l.footer}</span></footer></div>;
}
