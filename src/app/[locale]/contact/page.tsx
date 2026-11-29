import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

export const revalidate = 3600;

import ContactForm from "@/components/sections/Contact/ContactForm";
import Footer from "@/components/common/Footer";
import Header from "@/components/common/header";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "contact_us_page" });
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

export default async function Contact() {

    const t = await getTranslations('contact_us_page');

    return (
        <>
            <Header variant="black" />
            <div className="section relative">
                <div className="content-wrapper relative z-10 flex flex-col justify-center gap-[1.5625rem] py-[2rem] sm:py-[3.125rem]">
                    <div className="relative flex flex-col justify-center items-center gap-3 sm:gap-[1.5625rem] text-center max-w-[48rem] mx-auto">
                        <h1 className="text-center">{t('contact_form.title')}</h1>
                        <p className="text-center !text-[1rem] sm:!text-[1.125rem] text-[#666]">{t('contact_form.description')}</p>
                    </div>

                    <ContactForm />
                </div>
            </div>
            <Footer />
        </>
    );

} 