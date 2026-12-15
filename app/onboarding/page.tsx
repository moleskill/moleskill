import { redirect } from "next/navigation";
import { LogoGlyph } from "@/components/logo";
import { ProfileForm } from "@/components/profile-form";
import { getT } from "@/lib/i18n";
import { getUser } from "@/lib/auth";
import { isProfileComplete } from "@/lib/profile";
import type { Metadata } from "next";
import styles from "./profile.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await getT();
  return { title: profile.title };
}

export default async function OnboardingPage() {
  const user = await getUser();
  if (!user) redirect("/login");
  if (isProfileComplete(user)) redirect("/dashboard");
  const { profile, lang } = await getT();

  return <main className={styles.onboardingPage}>
    <div className={styles.onboardingShell}>
      <aside className={styles.story}>
        <div className={styles.brand}><span className={styles.brandMark}><LogoGlyph /></span><span>MOLESKILL · WORKSPACE</span></div>
        <div className={styles.storyCopy}><span>{profile.eyebrow}</span><h1>{profile.welcome}</h1><p>{profile.welcomeSub}</p></div>
        <div className={styles.art} aria-hidden="true"><span className={styles.orbit} /><span className={`${styles.orbit} ${styles.orbitTwo}`} /><span className={styles.artCore}><LogoGlyph /></span><i className={`${styles.artNode} ${styles.artNodeOne}`} /><i className={`${styles.artNode} ${styles.artNodeTwo}`} /><i className={`${styles.artNode} ${styles.artNodeThree}`} /></div>
        <p className={styles.storyFoot}>YOUR CONVERSATIONS · YOUR LANGUAGE</p>
      </aside>
        <div className={styles.formColumn}><ProfileForm copy={profile} firstName={user.firstName ?? ""} lastName={user.lastName ?? ""} jobTitle={user.jobTitle ?? ""} preferredLanguage={user.preferredLanguage ?? lang} avatarPath={user.avatarPath} onboarding /></div>
    </div>
  </main>;
}
