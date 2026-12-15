"use server";

import { getUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import type { Lang } from "@/lib/languages";

export async function saveLanguagePreference(lang: Lang) {
  const user = await getUser();
  if (!user) return;
  await prisma.user.update({ where: { id: user.id }, data: { lang } });
}
