import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages } from "next-intl/server";
import { routing } from "../../../i18n/routing";
import GoogleAnalyticsModule from "@/components/common/Analytics";
import { Analytics } from "@vercel/analytics/next"
import "../globals.css";
;
import FeedbackWidget from "@/components/common/FeedbackWidget";
import { CurrencyProvider } from "@/context/CurrencyContext";


export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  icons: {
    icon: "https://website-files.dayarathna.me/rcsl/common/favicon.png",
    shortcut: "https://website-files.dayarathna.me/rcsl/common/favicon.png",
    apple: "https://website-files.dayarathna.me/rcsl/common/favicon.png",
  },
};

export default async function LocaleLayout({
  children,
  params,
}: LayoutProps<"/[locale]">) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  const messages = await getMessages();

  return (
    <html
      lang={locale}
    >
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider messages={messages}>
          <CurrencyProvider>
            {children}
          </CurrencyProvider>
        </NextIntlClientProvider>
        <GoogleAnalyticsModule gaId={process.env.G_ANALYTIC_ID as string} gtmId={process.env.GTM_ID as string} gtm={process.env.GTM} />
        <Analytics />
        <FeedbackWidget />
      </body>
    </html>
  );
}
