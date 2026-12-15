import { NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { apiContext } from "@/lib/context";
import { isUuid } from "@/lib/validate";
import { checkRateLimit } from "@/lib/rate-limit";
import { TRANSLATION_RULES } from "@/lib/rate-window";
import { tooManyRequests } from "@/lib/http";
import { translateTranscript } from "@/lib/translate-transcript";
import { isGroqAuthError } from "@/lib/groq";

export const maxDuration = 300;

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const c = await apiContext();
  if ("res" in c) return c.res;
  const { ctx } = c;
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: "meeting not found" }, { status: 404 });

  const meeting = await prisma.meeting.findFirst({
    where: { id, workspaceId: ctx.workspace.id, status: "DONE" },
    select: { transcript: true },
  });
  if (!meeting?.transcript) return NextResponse.json({ error: "meeting not found" }, { status: 404 });
  const targetLanguage = ctx.user.preferredLanguage;
  const sourceTranscriptHash = createHash("sha256").update(meeting.transcript).digest("hex");
  const uniqueKey = { meetingId_targetLanguage: { meetingId: id, targetLanguage } };
  let cacheAvailable = true;
  let cached: { transcript: string | null; sourceTranscriptHash: string | null } | null = null;
  try {
    cached = await prisma.meetingTranslation.findUnique({ where: uniqueKey, select: { transcript: true, sourceTranscriptHash: true } });
  } catch (error) {
    cacheAvailable = false;
    console.warn(`[translate:${id}] Translation cache unavailable`, error);
  }
  if (cached?.transcript && cached.sourceTranscriptHash === sourceTranscriptHash) {
    return NextResponse.json({ transcript: cached.transcript, cached: true, targetLanguage });
  }

  const limit = await checkRateLimit(ctx.user.id, "translate", TRANSLATION_RULES);
  if (!limit.ok) return tooManyRequests(limit.retryAfterSec);

  try {
    const translated = await translateTranscript(meeting.transcript, targetLanguage);
    const stillCurrent = await prisma.meeting.findFirst({ where: { id, workspaceId: ctx.workspace.id, status: "DONE", transcript: meeting.transcript }, select: { id: true } });
    if (!stillCurrent) return NextResponse.json({ error: "transcript changed" }, { status: 409 });
    if (cacheAvailable) await prisma.meetingTranslation.upsert({
        where: uniqueKey,
        create: { meetingId: id, targetLanguage, sourceTranscriptHash, transcript: translated },
        update: { sourceTranscriptHash, transcript: translated },
      }).catch((error) => console.warn(`[translate:${id}] Could not cache translation`, error));
    return NextResponse.json({ transcript: translated, cached: false, targetLanguage });
  } catch (error) {
    console.error(`[translate:${id}]`, error);
    if (isGroqAuthError(error)) return NextResponse.json({ error: "translation_provider_auth" }, { status: 503 });
    return NextResponse.json({ error: "translation_failed" }, { status: 502 });
  }
}
