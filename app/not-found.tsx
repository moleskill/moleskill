import Link from "next/link";
import { ArrowUpRight, AudioLines, CircleHelp, Sparkles } from "lucide-react";
import { Logo } from "@/components/logo";
import { getT } from "@/lib/i18n";
import styles from "./not-found.module.css";

export default async function NotFound() {
  const { t } = await getT();
  return <main className={styles.page}>
    <div className={styles.ambient} aria-hidden="true" />
    <div className={styles.shell}>
      <header className={styles.header}>
        <Link href="/" aria-label="MoleSkill"><Logo /></Link>
        <span className={styles.status}><i /> MOLESKILL · 404</span>
      </header>

      <section className={styles.content}>
        <div className={styles.copy}>
          <span className={styles.eyebrow}><CircleHelp size={14} />{t.notFoundEyebrow}</span>
          <h1>{t.notFoundTitle}<span>.</span></h1>
          <p>{t.notFoundHint}</p>
          <Link className={styles.homeButton} href="/"><ArrowUpRight size={17} />{t.notFoundBack}</Link>
          <span className={styles.smallNote}>{t.notFoundBody}</span>
        </div>

        <div className={styles.visual} aria-hidden="true">
          <div className={styles.visualGrid} />
          <div className={styles.orbit} />
          <div className={styles.orbitInner} />
          <span className={styles.bigNumber}>404</span>
          <div className={styles.centerMark}><AudioLines size={27} strokeWidth={1.7} /></div>
          <span className={`${styles.spark} ${styles.sparkOne}`}><Sparkles size={16} /></span>
          <span className={`${styles.spark} ${styles.sparkTwo}`}><i /></span>
          <span className={`${styles.spark} ${styles.sparkThree}`}><i /></span>
          <div className={styles.floatCard}><i /><span>{t.notFoundDecor}</span></div>
        </div>
      </section>

      <footer className={styles.footer}><span>MOLESKILL</span><span>MEETINGS, MADE CLEAR.</span></footer>
    </div>
  </main>;
}
