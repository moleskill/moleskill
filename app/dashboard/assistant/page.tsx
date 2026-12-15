import { prisma } from "@/lib/prisma";
import { requireContext } from "@/lib/context";
import { getT } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { AssistantClient } from "./assistant-client";
import { PageHeader } from "@/components/ui/app-components";
import Link from "next/link";

export default async function AssistantPage() {
  const ctx = await requireContext();
  const { t } = await getT();
  const meetings = await prisma.meeting.count({ where: { workspaceId: ctx.workspace.id, status: "DONE", transcript: { not: null } } });
  const labels = Object.fromEntries(Object.entries(t).filter(([key]) => key.startsWith("ai")));
  return (
    <>
      <PageHeader title={t.aiName} subtitle={t.aiSub} action={<Link href="/dashboard/ask" className="btn btn-ghost min-h-11">{t.navAsk} ↗</Link>} />
      <AssistantClient t={labels} hasMeetings={meetings > 0} canAsk={can(ctx.role, "ask")} />
    </>
  );
}
