import { TeamPage } from "@/components/team/team-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/team">) {
  const { lang, dict } = await loadPage(params);
  return (
    <TeamPage
      lang={lang}
      dict={{
        common: dict.common,
        errors: dict.errors,
        validation: dict.validation,
        table: dict.table,
        roles: dict.roles,
        team: dict.team,
      }}
    />
  );
}
