import type { Metadata } from "next";
import { asc, desc } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import Header from "@/components/common/header";
import Footer from "@/components/common/Footer";
import GradientImage from "@/components/common/GradientImage";
import { db } from "@/db";
import { offers, type LocalizedText } from "@/db/schema";

export const revalidate = 3600;

interface OffersPageProps {
    params: Promise<{
        locale: string;
    }>;
}

export async function generateMetadata({
    params,
}: OffersPageProps): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "home_page.offers_section" });

    const title = `${t("title")} | RCSL Offers & Deals`;
    const description = t("description");

    return {
        title,
        description,
        openGraph: {
            title,
            description,
            locale,
            type: "website",
            images: [
                {
                    url: "/images/offers/airport-offer.jpg",
                    alt: title,
                },
            ],
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: ["/images/offers/airport-offer.jpg"],
        },
    };
}

export default async function OffersPage() {
    const locale = (await getLocale()) as keyof LocalizedText;
    const t = await getTranslations("home_page.offers_section");

    const allOffers = await db
        .select()
        .from(offers)
        .orderBy(desc(offers.order), desc(offers.createdAt));

    const isSingleOffer = allOffers.length === 1;

    return (
        <>
            <Header variant="black" />

            <main className="section relative">
                <div className="content-wrapper relative flex flex-col h-fit-content z-10 gap-[1.5625rem] !pt-[7rem] md:!pt-[8.5rem] !pb-[6rem]">
                    {/* Header */}
                    <div className="relative flex flex-col md:flex-row justify-between items-start w-full gap-4">
                        <h1 className="text-black max-w-[28.125rem] text-[2.25rem] md:text-[2.75rem] font-semibold leading-[120%] tracking-tight">
                            {t("title")}
                        </h1>
                        <p className="text-black max-w-[28.125rem] !text-[1.125rem] md:!text-[1.25rem] leading-[150%]">
                            {t("description")}
                        </p>
                    </div>

                    <div className="min-w-[1.25rem] min-h-[1.25rem] max-w-[1.25rem]"></div>

                    {/* Offers Grid: Same layout as home */}
                    {allOffers.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-[5rem] text-center">
                            <p className="text-[#7A7A7A] text-[1.125rem]">
                                No special offers available right now. Check back soon!
                            </p>
                        </div>
                    ) : (
                        <>
                            <div
                                className={`relative grid grid-cols-1 md:grid-cols-3 ${
                                    isSingleOffer
                                        ? "md:grid-rows-2 md:aspect-[1340/422.76]"
                                        : "md:grid-rows-4 md:aspect-[1340/870.52]"
                                } w-full gap-[1.5625rem]`}
                            >
                                {allOffers.slice(0, 4).map((offer, index) => {
                                    const isFirst = index === 0;
                                    const isEnded = offer.endDate
                                        ? new Date(offer.endDate).getTime() < Date.now()
                                        : false;
                                    const title =
                                        offer.offerTitle?.[locale] || offer.offerTitle?.en || "";
                                    const description =
                                        offer.offerDescription?.[locale] ||
                                        offer.offerDescription?.en ||
                                        "";
                                    const tag = isEnded
                                        ? locale === "ru"
                                            ? "Завершено"
                                            : locale === "fr"
                                                ? "Terminée"
                                                : locale === "de"
                                                    ? "Beendet"
                                                    : locale === "tr"
                                                        ? "Sona Erdi"
                                                        : locale === "zh"
                                                            ? "已结束"
                                                            : locale === "hi"
                                                                ? "समाप्त"
                                                                : locale === "ja"
                                                                    ? "終了"
                                                                    : locale === "it"
                                                                        ? "Terminata"
                                                                        : locale === "pl"
                                                                            ? "Zakończona"
                                                                            : "Ended"
                                        : offer.offerEyebrowTag?.[locale] ||
                                        offer.offerEyebrowTag?.en ||
                                        "Special Offer";
                                    const bannerSrc =
                                        offer.bannerImage || "/images/offers/airport-offer.jpg";
                                    const detailLink = `/${locale}/offers/${offer.id}`;

                                    const cardClass = isFirst
                                        ? "col-span-1 md:col-span-3 md:row-span-2 p-[1.5625rem] rounded-[0.625rem]"
                                        : "md:row-span-2 p-[1.5625rem] rounded-[0.625rem]";

                                    return (
                                        <GradientImage
                                            key={offer.id}
                                            src={bannerSrc}
                                            alt={title}
                                            direction={isFirst ? "left" : "top"}
                                            priority={isFirst}
                                            className={`${cardClass} relative group overflow-hidden`}
                                        >
                                            {/* Content Overlay */}
                                            <div className="relative flex flex-col gap-[0.625rem] justify-top items-left z-10 rounded-[0.625rem]">
                                                <div
                                                    className={`relative flex flex-col justify-center w-fit h-fit items-center ${isEnded ? "bg-[#4A4A4A]" : "bg-[#9A0000]"
                                                        } p-[0.625rem] rounded-[0.3125rem]`}
                                                >
                                                    <p className="text-white text-xs md:text-sm font-medium">
                                                        {tag}
                                                    </p>
                                                </div>
                                                <h3 className="text-white text-lg md:text-xl font-bold leading-tight">
                                                    {title}
                                                </h3>
                                                <p className="text-white max-w-[31.25rem] text-sm md:text-base leading-relaxed opacity-95">
                                                    {description}
                                                </p>
                                            </div>

                                            {/* Clickable Overlay Link to Detail Page */}
                                            {offer.fromMenu && offer.externalLink ? (
                                                <Link
                                                    href={offer.externalLink}
                                                    className="absolute inset-0 z-20 cursor-pointer"
                                                    aria-label={title} />
                                            ) : (
                                                <Link
                                                    href={detailLink}
                                                    className="absolute inset-0 z-20 cursor-pointer"
                                                    aria-label={title}
                                                />
                                            )}
                                        </GradientImage>
                                    );
                                })}
                            </div>

                            {allOffers.length > 4 && (
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-[1.5625rem] w-full">
                                    {allOffers.slice(4).map((offer) => {
                                        const isEnded = offer.endDate
                                            ? new Date(offer.endDate).getTime() < Date.now()
                                            : false;
                                        const title =
                                            offer.offerTitle?.[locale] || offer.offerTitle?.en || "";
                                        const description =
                                            offer.offerDescription?.[locale] ||
                                            offer.offerDescription?.en ||
                                            "";
                                        const tag = isEnded
                                            ? locale === "ru"
                                                ? "Завершено"
                                                : locale === "fr"
                                                    ? "Terminée"
                                                    : locale === "de"
                                                        ? "Beendet"
                                                        : locale === "tr"
                                                            ? "Sona Erdi"
                                                            : locale === "zh"
                                                                ? "已结束"
                                                                : locale === "hi"
                                                                    ? "समाप्त"
                                                                    : locale === "ja"
                                                                        ? "終了"
                                                                        : locale === "it"
                                                                            ? "Terminata"
                                                                            : locale === "pl"
                                                                                ? "Zakończona"
                                                                                : "Ended"
                                            : offer.offerEyebrowTag?.[locale] ||
                                            offer.offerEyebrowTag?.en ||
                                            "Special Offer";
                                        const bannerSrc =
                                            offer.bannerImage || "/images/offers/airport-offer.jpg";
                                        const detailLink = `/${locale}/offers/${offer.id}`;

                                        return (
                                            <GradientImage
                                                key={offer.id}
                                                src={bannerSrc}
                                                alt={title}
                                                direction="top"
                                                className="min-h-[18rem] md:h-[22rem] p-[1.5625rem] rounded-[0.625rem] relative group overflow-hidden"
                                            >
                                                <div className="relative flex flex-col gap-[0.625rem] justify-top items-left z-10 rounded-[0.625rem]">
                                                    <div
                                                        className={`relative flex flex-col justify-center w-fit h-fit items-center ${isEnded ? "bg-[#4A4A4A]" : "bg-[#9A0000]"
                                                            } p-[0.625rem] rounded-[0.3125rem]`}
                                                    >
                                                        <p className="text-white text-xs md:text-sm font-medium">
                                                            {tag}
                                                        </p>
                                                    </div>
                                                    <h3 className="text-white text-lg md:text-xl font-bold leading-tight">
                                                        {title}
                                                    </h3>
                                                    <p className="text-white text-sm md:text-base leading-relaxed opacity-95 line-clamp-3">
                                                        {description}
                                                    </p>
                                                </div>

                                                <Link
                                                    href={detailLink}
                                                    className="absolute inset-0 z-20 cursor-pointer"
                                                    aria-label={title}
                                                />
                                            </GradientImage>
                                        );
                                    })}
                                </div>
                            )}
                        </>
                    )}
                </div>
            </main>

            <Footer />
        </>
    );
}
