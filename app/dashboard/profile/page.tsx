import { redirect } from "next/navigation";
import Link from "next/link";
import { PageHeader } from "@/components/ui/app-components";
import { ProfileForm } from "@/components/profile-form";
import { getT } from "@/lib/i18n";
import { requireContext } from "@/lib/context";
import { isProfileComplete } from "@/lib/profile";
import styles from "@/app/onboarding/profile.module.css";

export default async function ProfilePage() {
  const [ctx, { t, profile }] = await Promise.all([requireContext(), getT()]);
  if (!isProfileComplete(ctx.user)) redirect("/onboarding");
  return <div className={styles.standaloneProfile}>
    <PageHeader title={profile.profileMenu} subtitle={profile.subtitle} action={<Link className="btn btn-ghost min-h-11" href="/dashboard/workspace">{t.wsTitle}</Link>} />
    <ProfileForm copy={profile} firstName={ctx.user.firstName ?? ""} lastName={ctx.user.lastName ?? ""} jobTitle={ctx.user.jobTitle ?? ""} preferredLanguage={ctx.user.preferredLanguage} avatarPath={ctx.user.avatarPath} onboarding={false} />
  </div>;
}
