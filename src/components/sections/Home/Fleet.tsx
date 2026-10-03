import { getTranslations } from "next-intl/server";
import Image from "next/image";

export default async function Fleet() {
    const t = await getTranslations("home_page");

    return (

        <div className="section relative">
        <div className="content-wrapper relative flex flex-col h-fit-content z-10 gap-[3.125rem]">
          
          <div className="flex flexo-row relative justify-between">
              <h2 className="text-black max-w-[28.125rem]"> {t('fleet_section.title')} </h2>
              <p className="text-black max-w-[27.5rem]"> {t('fleet_section.description')} </p>
          </div>

          <div className="min-w-[1.25rem] min-h-[1.25rem] max-w-[1.25rem]"></div>

          <div className="relative grid grid-cols-3 grid-rows-4 w-full gap-[1.5625rem]">

            <div className="col-span-2 row-span-2 w-full h-full flex flex-row items-center justify-center gap-[2.5rem] bg-[#F2F2F2] rounded-[0.625rem]">

              <div className="gap-[1.5625rem] p-[1.5625rem] items-left justify-top w-full h-full">
                            <Image
                              src="/images/fleet/city_car.png"
                              alt="City Car"
                              width={380}
                              height={304}
                              className="w-[23.75rem] h-auto object-contain"
                            />

                            <div className="gap-[0.625rem] flex flex-col max-w-[15.625rem]">

                              <h3 className="text-black">
                                {t('fleet_section.city_car.title')}
                              </h3>
                              <p className="text-black">
                                {t('fleet_section.city_car.description')}
                              </p>

                            </div>
              </div>
              <div className="gap-[1.5625rem] p-[1.5625rem] items-left justify-top w-full h-full">
                            <Image
                              src="/images/fleet/station_wagon.png"
                              alt="City Car"
                              width={380}
                              height={304}
                              className="w-[23.75rem] h-auto object-contain"
                            />

                            <div className="gap-[0.625rem] flex flex-col max-w-[15.625rem]">

                              <h3 className="text-black">
                                {t('fleet_section.station_wagon.title')}
                              </h3>
                              <p className="text-black">
                                {t('fleet_section.station_wagon.description')}
                              </p>

                            </div>
              </div>

            </div>
            <div className="col-span-1 row-span-2 w-full h-full flex flex-row items-center justify-center gap-[2.5rem] bg-[#F2F2F2] rounded-[0.625rem]">
              <div className="gap-[1.5625rem] p-[1.5625rem] items-left justify-top w-full h-full">
                              <Image
                                src="/images/fleet/suv.png"
                                alt="City Car"
                                width={380}
                                height={304}
                                className="w-[23.75rem] h-auto object-contain"
                              />

                              <div className="gap-[0.625rem] flex flex-col max-w-[15.625rem]">

                                <h3 className="text-black">
                                  {t('fleet_section.suv.title')}
                                </h3>
                                <p className="text-black">
                                  {t('fleet_section.suv.description')}
                                </p>

                              </div>
                </div>
            </div>
            <div className="col-span-1 row-span-2 w-full h-full flex flex-row items-center justify-center gap-[2.5rem] bg-[#F2F2F2] rounded-[0.625rem]">
              <div className="gap-[1.5625rem] p-[1.5625rem] items-left justify-top w-full h-full">
                              <Image
                                src="/images/fleet/premium.png"
                                alt="City Car"
                                width={380}
                                height={304}
                                className="w-[23.75rem] h-auto object-contain"
                              />

                              <div className="gap-[0.625rem] flex flex-col max-w-[15.625rem]">

                                <h3 className="text-black">
                                  {t('fleet_section.premium.title')}
                                </h3>
                                <p className="text-black">
                                  {t('fleet_section.premium.description')}
                                </p>

                              </div>
                </div>
            </div>
            <div className="col-span-2 row-span-2 w-full h-full flex flex-row items-center justify-center gap-[2.5rem] bg-[#F2F2F2] rounded-[0.625rem]">
              <div className="gap-[1.5625rem] p-[1.5625rem] items-left justify-top w-full h-full">
                              <Image
                                src="/images/fleet/vans.png"
                                alt="City Car"
                                width={380}
                                height={304}
                                className="w-[23.75rem] h-auto object-contain"
                              />

                              <div className="gap-[0.625rem] flex flex-col max-w-[15.625rem]">

                                <h3 className="text-black">
                                  {t('fleet_section.vans.title')}
                                </h3>
                                <p className="text-black">
                                  {t('fleet_section.vans.description')}
                                </p>

                              </div>
                </div>
                <div className="gap-[1.5625rem] p-[1.5625rem] items-left justify-top w-full h-full">
                              <Image
                                src="/images/fleet/minivan.png"
                                alt="City Car"
                                width={380}
                                height={304}
                                className="w-[23.75rem] h-auto object-contain"
                              />

                              <div className="gap-[0.625rem] flex flex-col max-w-[15.625rem]">

                                <h3 className="text-black">
                                  {t('fleet_section.mini_vans.title')}
                                </h3>
                                <p className="text-black">
                                  {t('fleet_section.mini_vans.description')}
                                </p>

                              </div>
                </div>
            </div>
          
          
          </div>

        </div>

      </div>

    )
}