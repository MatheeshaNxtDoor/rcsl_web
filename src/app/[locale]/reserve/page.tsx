import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import ReservationFlow from "@/components/sections/Reservation/ReservationFlow";
import Footer from "@/components/common/Footer";
import Header from "@/components/common/header";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "reservation_page" });
    const ogImage = "/images/hero/hero-image-back.jpeg";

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

export default async function Reservation() {
    const t = await getTranslations('');

    return (
        <>
            <Header variant="black" />
            <ReservationFlow />
            <Footer />
        </>
    )
}