import Link from "next/link";
import { BatchBackdrop } from "@/components/batch-backdrop";
import { BatchShowcase } from "@/components/batch-showcase";
import { LanguageSwitcher } from "@/components/language-switcher";
import { loadPage } from "../page-data";

/**
 * Large screens: a green description panel beside the form.
 * Small screens: one centered column ordered brand → title → form → description. The panel's boxes use
 * `display: contents` there so their children can be re-ordered around the form with `order-*`.
 */
export default async function AuthLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang, dict } = await loadPage(params);
  return (
    <div className="flex h-dvh flex-col gap-5 cramped:gap-3 overflow-y-auto px-6 pb-6 sm:px-14 lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-0 lg:p-0">
      <aside className="contents lg:flex lg:flex-col lg:gap-10 lg:short:gap-4 lg:bg-panel lg:py-6 lg:cramped:py-4 lg:ps-20 lg:pe-10 lg:text-panel-foreground xl:ps-28 xl:pe-10">
        <div className="order-1 flex items-center justify-between pt-4 cramped:pt-2 lg:order-none lg:justify-start lg:pt-0">
          <Link
            href={`/${lang}/login`}
            className="inline-flex w-fit items-center gap-2.5 rounded-md py-1 text-xl font-semibold tracking-tight"
          >
            <span
              aria-hidden
              className="grid size-8 place-items-center rounded-md bg-accent text-sm font-bold text-white"
            >
              S
            </span>
            {dict.common.appName}
          </Link>
          {/* On small screens the switcher lives in the brand row; on large ones it sits above the form. */}
          <div className="lg:hidden">
            <LanguageSwitcher current={lang} label={dict.common.language} />
          </div>
        </div>

        <div className="contents lg:my-auto lg:flex lg:max-w-md lg:flex-col lg:gap-4 lg:pb-4 lg:cramped:gap-3 lg:cramped:pb-0">
          <p className="order-4 mt-1 whitespace-nowrap border-t border-black/10 pt-5 cramped:pt-3 text-start md:order-2 md:mt-4 md:border-0 md:pt-0 text-xl font-semibold leading-snug tracking-tight sm:text-3xl lg:order-none lg:mt-0 lg:whitespace-normal lg:border-0 lg:pt-0">
            <span
              aria-hidden
              className="mb-4 block h-1 w-10 rounded-full bg-accent lg:bg-[#7FA3FF]"
            />
            {dict.common.tagline}
          </p>
          <p className="order-5 -mt-3 text-start md:order-3 md:-mt-4 md:max-w-xl text-sm leading-relaxed text-foreground/65 sm:text-base lg:order-none lg:mt-0 lg:text-start lg:text-panel-foreground/70">
            {dict.login.description}
          </p>
          <div className="order-6 mx-auto hidden w-full max-w-md lg:order-none lg:block lg:mx-0 lg:mt-8 lg:cramped:mt-4">
            <BatchShowcase dict={dict.showcase} />
          </div>
        </div>
      </aside>

      <div className="order-3 mt-1 md:order-5 md:mt-2 md:border-t md:border-black/10 md:pt-8 lg:relative lg:order-none lg:mt-0 lg:flex lg:flex-col lg:overflow-hidden lg:border-0 lg:pt-0">
        <BatchBackdrop label={dict.common.batch} />
        <div className="relative hidden justify-end px-8 py-5 sm:px-14 lg:flex lg:ps-20 lg:pe-10 lg:py-6 xl:ps-28 xl:pe-10">
          <LanguageSwitcher current={lang} label={dict.common.language} />
        </div>
        <main className="relative flex justify-center lg:flex-1 lg:items-center lg:px-20 lg:pb-8 lg:pt-0 xl:px-28">
          <div className="w-full max-w-md lg:rounded-2xl lg:border lg:border-black/[0.04] lg:bg-background lg:p-10 lg:shadow-[0_2px_6px_rgba(20,30,25,0.06),0_24px_56px_-12px_rgba(20,30,25,0.28)]">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
