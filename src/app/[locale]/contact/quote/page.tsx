import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";

import QuotationForm from "@/components/sections/Contact/QuotationForm";
import Footer from "@/components/common/Footer";
import Header from "@/components/common/header";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "request_a_quotation_page" });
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

export default async function Quote() {
    const t = await getTranslations("request_a_quotation_page");

    return (
        <>
            <Header variant="black" />
            <section className="section relative">
                <div className="content-wrapper relative z-10 flex flex-col items-center justify-center gap-4 sm:gap-[1.5625rem] py-[2rem] sm:py-[3.125rem]">
                    <div className="flex flex-col items-center text-center max-w-[48rem] mx-auto gap-2 sm:gap-3">
                        <h1 className="text-center">{t("title")}</h1>
                        <p className="text-center !text-[1rem] sm:!text-[1.125rem] text-[#666]">
                            {t("contact_form.description")}
                        </p>
                    </div>

                    <QuotationForm />
                </div>
            </section>
            <Footer />
        </>
    );
}
