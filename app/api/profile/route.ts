import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { admin } from "@/lib/supabase/admin";
import { isLang } from "@/lib/languages";

const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_AVATAR_BYTES = 4 * 1024 * 1024;

export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const form = await request.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "invalid_form" }, { status: 400 });
  const firstName = String(form.get("firstName") ?? "").trim().slice(0, 60);
  const lastName = String(form.get("lastName") ?? "").trim().slice(0, 60);
  const jobTitle = String(form.get("jobTitle") ?? "").trim().slice(0, 80);
  const rawLanguage = String(form.get("preferredLanguage") ?? "");
  if (!firstName || !lastName || !jobTitle) return NextResponse.json({ error: "profile_required" }, { status: 400 });
  if (!isLang(rawLanguage)) return NextResponse.json({ error: "invalid_language" }, { status: 400 });

  const candidate = form.get("avatar");
  let avatarPath = user.avatarPath;
  let uploadedPath: string | null = null;
  if (candidate instanceof File && candidate.size > 0) {
    const extension = IMAGE_TYPES[candidate.type];
    if (!extension || candidate.size > MAX_AVATAR_BYTES) return NextResponse.json({ error: "invalid_avatar" }, { status: 400 });
    uploadedPath = `avatars/${user.id}/${crypto.randomUUID()}.${extension}`;
    const result = await admin().storage.from("meetings").upload(uploadedPath, candidate, { contentType: candidate.type, upsert: false, cacheControl: "3600" });
    if (result.error) return NextResponse.json({ error: "avatar_upload_failed" }, { status: 502 });
    avatarPath = uploadedPath;
  }

  try {
    await prisma.user.update({ where: { id: user.id }, data: { firstName, lastName, jobTitle, preferredLanguage: rawLanguage, avatarPath } });
  } catch (error) {
    if (uploadedPath) await admin().storage.from("meetings").remove([uploadedPath]).catch(() => undefined);
    console.error("[profile] Could not save profile", error);
    return NextResponse.json({ error: "profile_save_failed" }, { status: 500 });
  }

  if (uploadedPath && user.avatarPath) await admin().storage.from("meetings").remove([user.avatarPath]).catch(() => undefined);
  return NextResponse.json({ ok: true });
}
