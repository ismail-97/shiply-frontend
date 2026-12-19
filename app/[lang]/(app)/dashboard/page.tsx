import { DashboardContent } from "@/components/dashboard-content";
import { loadPage } from "../../page-data";

export default async function DashboardPage({ params }: PageProps<"/[lang]/dashboard">) {
  const { lang, dict } = await loadPage(params);
  return <DashboardContent lang={lang} dict={{ dashboard: dict.dashboard, roles: dict.roles }} />;
}
