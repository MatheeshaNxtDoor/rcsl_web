import { getTranslations } from "next-intl/server";

import GradientImage from "@/components/common/GradientImage";
import ReservationEngine from "@/components/common/ReservationForm";
import { getReservationLocations } from '@/lib/hq-api/location-fetcher';


export const dynamic = 'force-dynamic';

export default async function Hero() {
  const t = await getTranslations("home_page");

  const locations = await getReservationLocations();

  return (
    <section className="section relative">
      {/* Hero Content */}
      <div className="content-wrapper relative z-11 flex lg:h-fit-content flex-col !pt-[6rem] lg:!pt-[9.375rem] lg:justify-center gap-[0.625rem] lg:gap-[1.5625rem]">
        <h1 className="text-white">
          {t("hero_section.title")}
        </h1>

        <p className=" text-white mb-[1.25rem] lg:mb-[3.125rem] sm:!text-[1.39rem] md:!text-[1.69rem] lg:!text-[1.85rem] !text-[1.08rem]">
          {t("hero_section.description")}
        </p>
        <ReservationEngine locations={locations} />
      </div>

      {/* Hero Background */}
      <GradientImage
        src="/images/hero/hero-image-back.jpeg"
        alt="Hero Background"
        direction="top-left"
        priority
        absolute
      />
    </section>
  );
}