import { getTranslations } from "next-intl/server";

export default async function Fleet() {
  const t = await getTranslations("home_page");

  return (
    <div className="section relative overflow-hidden">
      <div className="content-wrapper relative z-10 flex h-fit flex-col gap-[3.125rem] px-4 sm:px-6 lg:px-0">
        <div className="headings-wrapper">
          <h2 className="text-black max-w-[28.125rem]"> {t('fleet_section.title')} </h2>
          <p className="text-black max-w-[27.5rem]"> {t('fleet_section.description')} </p>
        </div>

        <div className="h-[1.25rem] w-[1.25rem]"></div>

        <div className="relative grid w-full grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-3 lg:grid-rows-4 lg:gap-[1.5625rem]">
          <div className="grid min-w-0 grid-cols-1 gap-4 rounded-[0.625rem] bg-[#F2F2F2] p-4 sm:gap-5 sm:p-5 lg:col-span-2 lg:row-span-2 lg:grid-cols-2 lg:gap-[1.5625rem] lg:p-0">
            <div className="flex min-w-0 flex-col items-center justify-start gap-[1.5625rem] p-2 sm:p-4 lg:items-start lg:p-[1.5625rem]">
              <img
                src="https://website-files.dayarathna.me/rcsl/fleet/city_car.png"
                alt="City Car"
                width={380}
                height={304}
                className="h-auto w-full max-w-[23.75rem] object-contain"
              />
              <div className="flex max-w-[15.625rem] flex-col gap-[0.625rem] text-center lg:text-left">
                <h3 className="text-black">{t('fleet_section.city_car.title')}</h3>
                <p className="text-black !text-[1.20rem]">{t('fleet_section.city_car.description')}</p>
              </div>
            </div>

            <div className="flex min-w-0 flex-col items-center justify-start gap-[1.5625rem] p-2 sm:p-4 lg:items-start lg:p-[1.5625rem]">
              <img
                src="https://website-files.dayarathna.me/rcsl/fleet/station_wagon.png"
                alt="Station Wagon"
                width={380}
                height={304}
                className="h-auto w-full max-w-[23.75rem] object-contain"
              />
              <div className="flex max-w-[15.625rem] flex-col gap-[0.625rem] text-center lg:text-left">
                <h3 className="text-black">{t('fleet_section.station_wagon.title')}</h3>
                <p className="text-black !text-[1.20rem]">{t('fleet_section.station_wagon.description')}</p>
              </div>
            </div>
          </div>

          <div className="min-w-0 rounded-[0.625rem] bg-[#F2F2F2] lg:col-span-1 lg:row-span-2">
            <div className="flex h-full min-w-0 flex-col items-center justify-start gap-[1.5625rem] p-5 sm:p-6 lg:items-start lg:p-[1.5625rem]">
              <img
                src="https://website-files.dayarathna.me/rcsl/fleet/suv.png"
                alt="SUV"
                width={380}
                height={304}
                className="h-auto w-full max-w-[23.75rem] object-contain"
              />
              <div className="flex max-w-[15.625rem] flex-col gap-[0.625rem] text-center lg:text-left">
                <h3 className="text-black">{t('fleet_section.suv.title')}</h3>
                <p className="text-black !text-[1.20rem]">{t('fleet_section.suv.description')}</p>
              </div>
            </div>
          </div>

          <div className="min-w-0 rounded-[0.625rem] bg-[#F2F2F2] lg:col-span-1 lg:row-span-2">
            <div className="flex h-full min-w-0 flex-col items-center justify-start gap-[1.5625rem] p-5 sm:p-6 lg:items-start lg:p-[1.5625rem]">
              <img
                src="https://website-files.dayarathna.me/rcsl/fleet/premium.png"
                alt="Premium Car"
                width={380}
                height={304}
                className="h-auto w-full max-w-[23.75rem] object-contain"
              />
              <div className="flex max-w-[15.625rem] flex-col gap-[0.625rem] text-center lg:text-left">
                <h3 className="text-black">{t('fleet_section.premium.title')}</h3>
                <p className="text-black !text-[1.20rem]">{t('fleet_section.premium.description')}</p>
              </div>
            </div>
          </div>

          <div className="grid min-w-0 grid-cols-1 gap-4 rounded-[0.625rem] bg-[#F2F2F2] p-4 sm:gap-5 sm:p-5 lg:col-span-2 lg:row-span-2 lg:grid-cols-2 lg:gap-[1.5625rem] lg:p-0">
            <div className="flex min-w-0 flex-col items-center justify-start gap-[1.5625rem] p-2 sm:p-4 lg:items-start lg:p-[1.5625rem]">
              <img
                src="https://website-files.dayarathna.me/rcsl/fleet/vans.png"
                alt="Vans"
                width={380}
                height={304}
                className="h-auto w-full max-w-[23.75rem] object-contain"
              />
              <div className="flex max-w-[15.625rem] flex-col gap-[0.625rem] text-center lg:text-left">
                <h3 className="text-black">{t('fleet_section.vans.title')}</h3>
                <p className="text-black !text-[1.20rem]">{t('fleet_section.vans.description')}</p>
              </div>
            </div>

            <div className="flex min-w-0 flex-col items-center justify-start gap-[1.5625rem] p-2 sm:p-4 lg:items-start lg:p-[1.5625rem]">
              <img
                src="https://website-files.dayarathna.me/rcsl/fleet/minivan.png"
                alt="Mini Vans"
                width={380}
                height={304}
                className="h-auto w-full max-w-[23.75rem] object-contain"
              />
              <div className="flex max-w-[15.625rem] flex-col gap-[0.625rem] text-center lg:text-left">
                <h3 className="text-black">{t('fleet_section.mini_vans.title')}</h3>
                <p className="text-black !text-[1.20rem]">{t('fleet_section.mini_vans.description')}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
