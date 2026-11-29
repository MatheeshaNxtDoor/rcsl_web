import type { Metadata } from "next";
import Footer from "@/components/common/Footer";
import Header from "@/components/common/header";
import Heading from "@/components/sections/about/Heading";
import Hero from "@/components/sections/about/Hero";
import Values from "@/components/sections/about/Values";
import Vision from "@/components/sections/about/Vision";
import Blogs from "@/components/sections/Home/Blogs";
import FAQSection from "@/components/sections/Home/FAQSection";
import Fleet from "@/components/sections/Home/FleetHorizontally";
import Metrics from "@/components/sections/Home/Metrics";
import { getTranslations } from "next-intl/server";

export const revalidate = 3600;

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "about_us_page" });
    const ogImage = "/images/common/about-hero.jpg";

    const title = t("seo_title");
    const description = t("seo_description");

    return {
        title,
        description,
        openGraph: {
            title,
            description,
            siteName: t("title"),
            locale,
            type: "website",
            images: [
                {
                    url: ogImage,
                    alt: title,
                },
            ],
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: [ogImage],
        },
    };
}

export default async function About() {

    return (
        <>
            <Header />
            <Hero />
            <Heading />
            <Values />
            <Vision />
            <Metrics />
            <Fleet />
            <Blogs />
            <FAQSection />
            <Footer />
        </>
    )
}