import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

export const FREE_MINUTES = 120;
export const FREE_SECONDS = FREE_MINUTES * 60;

export class QuotaExceededError extends Error {
  constructor() { super("quota_exceeded"); }
}

export async function getQuotaUsedSeconds(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { processingSecondsUsed: true } });
  return user?.processingSecondsUsed ?? 0;
}

export async function canUseMinutes(userId: string, seconds: number) {
  if (!Number.isInteger(seconds) || seconds <= 0) return false;
  return (await getQuotaUsedSeconds(userId)) + seconds <= FREE_SECONDS;
}

/** Serializes the final quota check and meeting insert so concurrent uploads cannot overdraw the allowance. */
export async function assertQuotaInTransaction(tx: Prisma.TransactionClient, userId: string, seconds: number) {
  await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${userId}, 0))`;
  const user = await tx.user.findUnique({ where: { id: userId }, select: { processingSecondsUsed: true } });
  if (!user || !Number.isInteger(seconds) || seconds <= 0 || user.processingSecondsUsed + seconds > FREE_SECONDS) throw new QuotaExceededError();
  await tx.user.update({ where: { id: userId }, data: { processingSecondsUsed: { increment: seconds } } });
}
