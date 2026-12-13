import { prisma } from "@/lib/prisma";
import { requireContext } from "@/lib/context";
import { getT } from "@/lib/i18n";
import { can } from "@/lib/permissions";
import { AssistantClient } from "./assistant-client";
import { PageHeader } from "@/components/ui/app-components";

export default async function AssistantPage() {
  const ctx = await requireContext();
  const { t, lang } = await getT();
  const meetings = await prisma.meeting.count({ where: { workspaceId: ctx.workspace.id, status: "DONE", transcript: { not: null } } });
  const labels = Object.fromEntries(Object.entries(t).filter(([key]) => key.startsWith("ai")));
  return (
    <>
      <PageHeader title={t.aiName} subtitle={t.aiSub} />
      <AssistantClient t={labels} lang={lang} hasMeetings={meetings > 0} canAsk={can(ctx.role, "ask")} />
    </>
  );
}
