import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { siteConfig } from "@/config/site";
import { htmlLang, isLocale, locales, ogLocale } from "@/i18n/config";
import { getMessagesFor, pickClientMessages } from "@/i18n/server";
import { I18nProvider } from "@/i18n/client";
import { getMainNav } from "@/content/navigation";
import { languageAlternates } from "@/lib/metadata";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { WhatsAppButton } from "@/components/layout/WhatsAppButton";
import "../globals.css";

// Plus Jakarta Sans — designed by Tokotype, an Indonesian type foundry. Self-hosted (OFL-1.1).
// Chinese text uses the system CJK fonts listed in globals.css (PingFang, Microsoft YaHei, Noto Sans SC).
const jakarta = localFont({
  src: "../../fonts/plus-jakarta-sans-latin-wght-normal.woff2",
  weight: "200 800",
  style: "normal",
  display: "swap",
  variable: "--font-jakarta",
});

// Noto Sans Bengali (Google, OFL-1.1), Bengali subset only. The unicode-range means browsers
// download it only for pages that contain Bengali text, so it is not preloaded.
const bengali = localFont({
  src: "../../fonts/noto-sans-bengali-bengali-wght-normal.woff2",
  weight: "400 700",
  style: "normal",
  display: "swap",
  preload: false,
  variable: "--font-bengali",
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0951-0952, U+0964-0965, U+0980-09FE, U+1CD0, U+1CD2, U+1CD5-1CD6, U+1CD8, U+1CE1, U+1CEA, U+1CED, U+1CF2, U+1CF5-1CF7, U+200C-200D, U+20B9, U+25CC, U+A8F1",
    },
  ],
});

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getMessagesFor(lang);
  return {
    metadataBase: new URL(siteConfig.url),
    title: { default: t.meta.title, template: `%s | ${siteConfig.name}` },
    description: t.meta.description,
    applicationName: siteConfig.name,
    openGraph: {
      type: "website",
      siteName: siteConfig.legalName,
      locale: ogLocale[lang],
      title: t.meta.title,
      description: t.meta.description,
      url: `/${lang}`,
    },
    twitter: { card: "summary_large_image" },
    alternates: { canonical: `/${lang}`, languages: languageAlternates("/") },
    formatDetection: { telephone: false, email: false, address: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#152b81",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getMessagesFor(lang);

  return (
    <html lang={htmlLang[lang]} className={`${jakarta.variable} ${bengali.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <I18nProvider locale={lang} t={pickClientMessages(t)}>
          <a
            href="#main"
            className="sr-only z-[60] rounded-[3px] bg-navy px-4 py-3 font-semibold text-ivory focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
          >
            {t.common.skipToContent}
          </a>
          <SiteHeader nav={getMainNav(t)} />
          <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
            {children}
          </main>
          <SiteFooter />
          <WhatsAppButton />
        </I18nProvider>
      </body>
    </html>
  );
}
