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
      <div className="content-wrapper relative z-10 flex h-screen max-h-[100vh] flex-col items-center justify-center gap-[3.125rem]">
        <h1 className="max-w-[40rem] text-center text-white">
          {t("hero_section.title")}
        </h1>

        <p className="max-w-[27.25rem] text-center text-white">
          {t("hero_section.description")}
        </p>
        <ReservationEngine locations={locations}/>
      </div>

      {/* Hero Background */}
      <GradientImage
        src="/images/hero/hero-image-back.jpeg"
        alt="Hero Background"
        direction="top"
        priority
        absolute
      />
    </section>
  );
}