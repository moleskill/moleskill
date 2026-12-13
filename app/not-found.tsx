import Link from "next/link";
import { getT } from "@/lib/i18n";
import { EmptyState } from "@/components/ui/app-components";

export default async function NotFound() {
  const { t } = await getT();
  return <main className="global-state"><EmptyState title={t.notFoundTitle} description={t.notFoundBody} action={<Link className="btn btn-primary" href="/">{t.goHome}</Link>} /></main>;
}
