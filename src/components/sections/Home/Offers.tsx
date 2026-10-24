import { asc, desc } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import Link from "next/link";
import GradientImage from "@/components/common/GradientImage";
import Button from "@/components/common/Button";
import { db } from "@/db";
import { offers, type LocalizedText } from "@/db/schema";

export default async function Offers() {
  const locale = (await getLocale()) as keyof LocalizedText;
  const t = await getTranslations("home_page");

  const dbOffers = await db
    .select()
    .from(offers)
    .orderBy(desc(offers.order), desc(offers.createdAt));

  // If no offers in DB, don't break layout
  if (dbOffers.length === 0) {
    return null;
  }

  return (
    <div className="section relative">
      <div className="content-wrapper relative flex flex-col h-fit-content z-10 gap-[3.125rem]">
        {/* Header */}
        <div className="flex flex-row relative justify-between">
          <h2 className="text-black max-w-[28.125rem]">{t("offers_section.title")}</h2>
          <p className="text-black max-w-[27.5rem] !text-[1.25rem]">
            {t("offers_section.description")}
          </p>
        </div>

        <div className="min-w-[1.25rem] min-h-[1.25rem] max-w-[1.25rem]"></div>

        {/* Offers Grid */}
        <div className="relative grid grid-cols-3 grid-rows-4 w-full aspect-[1340/870.52] gap-[1.5625rem]">
          {dbOffers.slice(0, 4).map((offer, index) => {
            const isFirst = index === 0;
            const isEnded = offer.endDate
              ? new Date(offer.endDate).getTime() < Date.now()
              : false;
            const title = offer.offerTitle?.[locale] || offer.offerTitle?.en || "";
            const description =
              offer.offerDescription?.[locale] || offer.offerDescription?.en || "";
            const tag = isEnded
              ? locale === "ru"
                ? "Завершено"
                : locale === "fr"
                ? "Terminée"
                : "Ended"
              : offer.offerEyebrowTag?.[locale] ||
                offer.offerEyebrowTag?.en ||
                "Special Offer";
            const bannerSrc = offer.bannerImage || "/images/offers/airport-offer.jpg";
            const targetLink =
              offer.externalLink && offer.externalLink.startsWith("http")
                ? offer.externalLink
                : `/${locale}/offers/${offer.id}`;

            const cardClass = isFirst
              ? "col-span-3 row-span-2 p-[1.5625rem] rounded-[0.625rem]"
              : "row-span-2 p-[1.5625rem] rounded-[0.625rem]";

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
                    className={`relative flex flex-col justify-center w-fit h-fit items-center ${
                      isEnded ? "bg-[#4A4A4A]" : "bg-[#9A0000]"
                    } p-[0.625rem] rounded-[0.3125rem]`}
                  >
                    <p className="text-white text-xs md:text-sm font-medium">{tag}</p>
                  </div>
                  <h3 className="text-white text-lg md:text-xl font-bold leading-tight">
                    {title}
                  </h3>
                  <p className="text-white max-w-[31.25rem] text-sm md:text-base leading-relaxed opacity-95">
                    {description}
                  </p>
                </div>

                {/* Clickable Card Overlay */}
                <Link
                  href={targetLink}
                  className="absolute inset-0 z-20 cursor-pointer"
                  aria-label={title}
                />
              </GradientImage>
            );
          })}
        </div>

        {/* CTA Bar */}
        <div className="flex flex-row gap-[1.5625rem] items-center">
          <p className="text-black w-fit whitespace-nowrap">{t("offers_section.cta_line")}</p>
          <div className="h-[1px] w-full bg-[#6B6B6B]"></div>
          <Link href={`/${locale}/offers`}>
            <Button variant="primary">{t("offers_section.cta_button_text")}</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}