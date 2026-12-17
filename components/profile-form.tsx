"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import { ArrowRight, Check, ImagePlus, Languages, LoaderCircle, UserRound } from "lucide-react";
import styles from "@/app/onboarding/profile.module.css";
import { LANGUAGES, LANGUAGE_INFO, type TranslationLanguage } from "@/lib/languages";

type Language = TranslationLanguage;
type Copy = Record<string, string>;

export function ProfileForm({ copy, firstName = "", lastName = "", jobTitle = "", preferredLanguage, avatarPath, onboarding }: {
  copy: Copy;
  firstName?: string;
  lastName?: string;
  jobTitle?: string;
  preferredLanguage: Language;
  avatarPath?: string | null;
  onboarding: boolean;
}) {
  const [givenName, setGivenName] = useState(firstName);
  const [familyName, setFamilyName] = useState(lastName);
  const [role, setRole] = useState(jobTitle);
  const [language, setLanguage] = useState<Language>(preferredLanguage);
  const [photo, setPhoto] = useState<File | null>(null);
  const preview = useMemo(() => photo ? URL.createObjectURL(photo) : avatarPath ? "/api/profile/avatar" : "", [photo, avatarPath]);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => () => { if (photo) URL.revokeObjectURL(preview); }, [photo, preview]);

  function choosePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 4 * 1024 * 1024) {
      setError(copy.invalidImage ?? "");
      event.currentTarget.value = "";
      return;
    }
    setError("");
    setPhoto(file);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    if (!givenName.trim() || !familyName.trim() || !role.trim()) {
      setError(copy.required ?? "");
      return;
    }
    setPending(true);
    setError("");
    try {
      const body = new FormData();
      body.set("firstName", givenName.trim());
      body.set("lastName", familyName.trim());
      body.set("jobTitle", role.trim());
      body.set("preferredLanguage", language);
      if (photo) body.set("avatar", photo);
      const response = await fetch("/api/profile", { method: "POST", body });
      if (!response.ok) throw new Error("profile_save_failed");
      window.location.assign(onboarding ? "/dashboard" : "/dashboard/profile");
    } catch {
      setError(copy.failed ?? "");
      setPending(false);
    }
  }

  return <form className={styles.form} onSubmit={submit}>
    <div className={styles.formHeading}>
      <div className={styles.formIcon}><UserRound size={18} /></div>
      <div><span>{copy.eyebrow}</span><h2>{copy.title}</h2><p>{copy.subtitle}</p></div>
    </div>
    <div className={styles.nameFields}>
      <label className={styles.field}><span>{copy.firstName}</span><input autoComplete="given-name" maxLength={60} required value={givenName} onChange={(event) => setGivenName(event.target.value)} /></label>
      <label className={styles.field}><span>{copy.lastName}</span><input autoComplete="family-name" maxLength={60} required value={familyName} onChange={(event) => setFamilyName(event.target.value)} /></label>
    </div>
    <label className={`${styles.field} ${styles.jobField}`}><span>{copy.jobTitle}</span><input autoComplete="organization-title" maxLength={80} placeholder={copy.jobPlaceholder} required value={role} onChange={(event) => setRole(event.target.value)} /></label>

    <div className={styles.profileRow}>
      <div className={styles.avatarPreview}>{preview ? <Image src={preview} alt="" width={46} height={46} unoptimized /> : <UserRound size={24} />}</div>
      <div className={styles.avatarCopy}><strong>{copy.avatar}</strong><span>{copy.avatarOptional}</span></div>
      <label className={styles.photoButton}><ImagePlus size={16} />{preview ? copy.changePhoto : copy.choosePhoto}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={choosePhoto} /></label>
    </div>

    <fieldset className={styles.languageFieldset}>
      <legend><Languages size={16} />{copy.language}</legend>
      <p>{copy.languageHint}</p>
      <div className={styles.languageChoices}>
        {LANGUAGES.map((value) => <button key={value} type="button" className={language === value ? styles.languageSelected : ""} aria-pressed={language === value} onClick={() => setLanguage(value)}><span>{value.toUpperCase()}</span><strong>{value === "ru" ? copy.russian : value === "en" ? copy.english : LANGUAGE_INFO[value].native}</strong>{language === value && <Check size={16} />}</button>)}
      </div>
    </fieldset>

    {error && <p className={styles.error} role="alert">{error}</p>}
    <button className={styles.submit} type="submit" disabled={pending}>{pending ? <><LoaderCircle className={styles.loader} size={17} />{copy.saving}</> : <>{copy.save}<ArrowRight size={17} /></>}</button>
  </form>;
}
