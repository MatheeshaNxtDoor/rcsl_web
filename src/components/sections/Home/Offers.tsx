import { desc } from "drizzle-orm";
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

  if (dbOffers.length === 0) {
    return null;
  }

  const isSingleOffer = dbOffers.length === 1;

  return (
    <div className="section relative overflow-hidden">
      <div className="content-wrapper relative z-10 flex h-fit flex-col gap-8 sm:gap-10 lg:gap-[3.125rem]">
        {/* Header */}
        <div className="headings-wrapper">
          <h2 className="text-black max-w-[28.125rem]">{t("offers_section.title")}</h2>
          <p className="text-black max-w-[27.5rem] !text-[1.25rem]">
            {t("offers_section.description")}
          </p>
        </div>

        <div className="h-5 w-5"></div>

        {/* Offers Grid */}
        <div
          className={`relative grid w-full grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-3 ${
            isSingleOffer
              ? "lg:grid-rows-2 lg:aspect-[1340/422.76]"
              : "lg:grid-rows-4 lg:aspect-[1340/870.52]"
          } lg:gap-[1.5625rem]`}
        >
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
            const bannerSrc = offer.bannerImage || "/images/offers/airport-offer.jpg";
            const targetLink =
              offer.externalLink && offer.externalLink.startsWith("http")
                ? offer.externalLink
                : `/${locale}/offers/${offer.id}`;

            const cardClass = isFirst
              ? "min-h-[22rem] lg:col-span-3 lg:row-span-2 lg:min-h-0"
              : "min-h-[22rem] lg:col-span-1 lg:row-span-2 lg:min-h-0";

            return (
              <GradientImage
                key={offer.id}
                src={bannerSrc}
                alt={title}
                direction={isFirst ? "left" : "top"}
                priority={isFirst}
                className={`${cardClass} relative group overflow-hidden rounded-[0.625rem] p-5 sm:p-6 lg:p-[1.5625rem]`}
              >
                {/* Content Overlay */}
                <div className="relative z-10 flex h-full flex-col items-start justify-start gap-[0.625rem] rounded-[0.625rem]">
                  <div
                    className={`relative flex w-fit items-center justify-center rounded-[0.3125rem] p-[0.625rem] ${isEnded ? "bg-[#4A4A4A]" : "bg-[#9A0000]"
                      }`}
                  >
                    <p className="text-xs font-medium text-white md:text-sm">{tag}</p>
                  </div>
                  <h3 className="text-lg font-bold leading-tight text-white md:text-xl">
                    {title}
                  </h3>
                  <p className="max-w-[31.25rem] text-sm leading-relaxed text-white opacity-95 md:text-base">
                    {description}
                  </p>
                </div>

                {/* Clickable Card Overlay */}

                {offer.fromMenu && offer.externalLink ? (
                  <Link
                    href={offer.externalLink}
                    className="absolute inset-0 z-20 cursor-pointer"
                    aria-label={title} />
                ) : (
                  <Link
                    href={targetLink}
                    className="absolute inset-0 z-20 cursor-pointer"
                    aria-label={title}
                  />
                )}

              </GradientImage>
            );
          })}
        </div>

        {/* CTA Bar */}
        <div className="flex flex-col lg:flex-row gap-[1.5625rem] justify-between items-center">
          <p className="text-black sm:w-fit sm:whitespace-nowrap">
            {t("offers_section.cta_line")}
          </p>
          <div className="hidden h-px min-w-0 flex-1 bg-[#6B6B6B] sm:block"></div>
          <Link href={`/${locale}/offers`} className="shrink-0">
            <Button variant="primary">{t("offers_section.cta_button_text")}</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
