import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

export const revalidate = 3600;

import Hero from "@/components/sections/Home/Hero";
import Offers from "@/components/sections/Home/Offers";
import Fleet from "@/components/sections/Home/FleetHorizontally";
import CTA from "@/components/common/CTA";
import Footer from "@/components/common/Footer";
import Metrics from "@/components/sections/Home/Metrics";
import Header from "@/components/common/header";
import Info from '@/components/sections/Home/Info';
import FAQSection from "@/components/sections/Home/FAQSection";
import Blogs from '@/components/sections/Home/Blogs';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'home_page' });

  const title = t('seo_title');
  const description = t('seo_description');

  const ogImage = '/images/hero/hero-image-back.jpeg';

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: t('title'),
      locale,
      type: 'website',
      images: [
        {
          url: ogImage,
          alt: title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}

export default async function Home() {

  const t = await getTranslations('home_page');


  return (
    <>
      <Header />
      <Hero />
      <Info />
      <Offers />
      <Metrics />
      <Fleet />
      <Blogs />
      <FAQSection />
      <CTA />
      <Footer />
    </>
  );
}
