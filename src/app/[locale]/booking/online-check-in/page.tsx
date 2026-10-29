import type { Metadata } from "next";
import GradientImage from "@/components/common/GradientImage";
import OnlineCheckInForm from "@/components/sections/Booking/LogOnlineCheckin";
import { getTranslations } from "next-intl/server";
import { getRandomAuthPlace, getLocalizedPlaceName } from "@/lib/auth-places";

export const dynamic = "force-dynamic";

export async function generateMetadata({
    params,
}: {
    params: Promise<{ locale: string }>;
}): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "online_check_in_page" });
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

export default async function LogOnlineCheckin({
    params,
}: {
    params: Promise<{ locale: string }>;
}) {

    const { locale } = await params;

    const t = await getTranslations('');

    const place = getRandomAuthPlace();
    const placeName = getLocalizedPlaceName(place, locale);

    return (
        <div className="section relative overflow-hidden">
            <div className="relative z-10 flex h-screen w-full flex-row items-center justify-center gap-[1.5625rem]">
                <GradientImage
                    src={place.src}
                    alt={placeName}
                    direction="bottom-left"
                    priority
                    className="lg:flex lg:flex-col lg:items-left lg:justify-bottom block hidden"
                >
                    <div className="flex flex-col items-left justify-end p-[4.6875rem] max-w-[22.625rem] h-full">
                        <p className="text-white !text-[1.5625rem] relative">{placeName}</p>
                    </div>
                </GradientImage>
                <div className="max-w-[45.25rem] w-full flex flex-col justify-center items-center">
                    <OnlineCheckInForm />
                </div>
            </div>
        </div>
    )
}
