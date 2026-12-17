import { redirect } from "next/navigation";
import { loadPage } from "./page-data";

// The sign-in page forwards people who already have a session to the dashboard.
export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await loadPage(params);
  redirect(`/${lang}/login`);
}
