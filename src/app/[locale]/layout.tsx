import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages } from "next-intl/server";
import { routing } from "../../../i18n/routing";
import "../globals.css";

import { GoogleAnalytics } from '@next/third-parties/google';
import FeedbackWidget from "@/components/common/FeedbackWidget";


export const metadata: Metadata = {
  icons: {
    icon: "/images/common/favicon.png",
    shortcut: "/images/common/favicon.png",
    apple: "/images/common/favicon.png",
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
          {children}
          <FeedbackWidget />
        </NextIntlClientProvider>
        <GoogleAnalytics gaId={process.env.G_ANALYTIC_ID as string} />
      </body>
    </html>
  );
}
