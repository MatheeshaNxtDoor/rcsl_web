import Header from "@/components/common/header";
import Hero from "@/components/sections/Business/Hero";
import Footer from "@/components/common/Footer"
import Fleet from "@/components/sections/Home/FleetHorizontally";
import CTA from "@/components/common/CTA";
import Features from "@/components/sections/Business/Features";
import FAQSection from "@/components/sections/Home/FAQSection";
import { getTranslations } from "next-intl/server";

import type { Metadata } from 'next';

export const revalidate = 3600;

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: 'business_page' });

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


export default async function Business() {
    const t = await getTranslations('')

    return (
        <>
            <Header />
            <Hero />
            <Features />
            <Fleet />
            <FAQSection />
            <CTA />
            <Footer />
        </>
    )
}