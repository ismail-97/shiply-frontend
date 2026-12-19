import { SettingsPage } from "@/components/settings/settings-page";
import { loadPage } from "../../page-data";

export default async function Page({ params }: PageProps<"/[lang]/settings">) {
  const { dict } = await loadPage(params);
  return (
    <SettingsPage
      dict={{ errors: dict.errors, validation: dict.validation, settings: dict.settings }}
    />
  );
}
