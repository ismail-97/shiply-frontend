import type { Metadata } from "next";
import { Geist, Noto_Sans_Arabic } from "next/font/google";
import { Toaster } from "@/components/ui/toaster";
import { defaultLocale, dirOf, hasLocale, locales } from "@/lib/i18n/config";
import { getDictionary } from "./dictionaries";
import "../globals.css";

// Turkish needs latin-ext (ğ, ş, İ, ı); Arabic gets its own face. Latin fonts have no Arabic glyphs.
const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin", "latin-ext"] });
const arabic = Noto_Sans_Arabic({ variable: "--font-arabic", subsets: ["arabic"] });

// Every locale is known at build time, so the layout (and the `dir` attribute) prerenders.
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  const { meta } = await getDictionary(hasLocale(lang) ? lang : defaultLocale);
  return {
    title: { default: meta.title, template: `%s · ${meta.title}` },
    description: meta.description,
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : defaultLocale;
  return (
    <html
      lang={locale}
      dir={dirOf(locale)}
      className={`${sans.variable} ${arabic.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <Toaster dir={dirOf(locale)} />
      </body>
    </html>
  );
}
