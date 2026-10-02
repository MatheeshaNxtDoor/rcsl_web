import {getTranslations} from 'next-intl/server';
import Image from "next/image";

import Button from "@/components/Button";
import GradientImage from "@/components/GradientImage";

export default async function Home() {

    const t = await getTranslations('home_page');
  return (
    <>
      <div className="section relative">
        {/* Hero Section */}
        {/* Set an image as a background, absolute position, cover the entire section */}

        <div className="content-wrapper relative flex flex-col items-center justify-center h-screen z-10 max-h-[100vh] gap-[3.125rem]">
          <h1 className="max-w-[40rem] text-center text-white"> {t('hero_section.title')} </h1>
          <p className="max-w-[27.25rem] text-center text-white"> {t('hero_section.description')} </p>
        </div>
        <GradientImage
          src="/images/hero/hero-image-back.jpeg"
          alt="Hero Background"
          direction="top"
          priority
          absolute
        />
      </div>

      {/* Offers Section */}
      <div className="section relative">


        <div className="content-wrapper relative flex flex-col h-fit-content z-10 gap-[3.125rem]">


          <div className="flex flexo-row relative justify-between">
              <h2 className="text-black max-w-[28.125rem]"> {t('offers_section.title')} </h2>
              <p className="text-black max-w-[27.5rem]"> {t('offers_section.description')} </p>
          </div>

          <div className="min-w-[1.25rem] min-h-[1.25rem] max-w-[1.25rem]"></div>

          <div className="relative grid grid-cols-3 grid-rows-4 w-full aspect-[1340/870.52] gap-[1.5625rem]">


            <GradientImage
              src="/images/offers/airport-offer.jpg"
              alt="Airport Offer"
              direction="left"
              priority
              className="col-span-3 row-span-2 p-[1.5625rem] rounded-[0.625rem]"
            >
              <div className="relative flex flex-col gap-[0.625rem] justify-top items-left z-10 rounded-[0.625rem]">
                <div className="relative flex flex-col justify-center w-fit h-fit items-center bg-[#9A0000] p-[0.625rem] rounded-[0.3125rem]">
                  <p className="text-white">Free airport pickup</p>
                </div>
                <h3 className="text-white">Airport Pickup Offer</h3>
                <p className="text-white max-w-[31.25rem]">Start your Sri Lankan adventure with a comfortable airport transfer at a special rate.</p>
              </div>
            </GradientImage>

            <GradientImage
              src="/images/offers/weekly-rental.jpg"
              alt="Airport Offer"
              direction="top"
              priority
              className="row-span-2 p-[1.5625rem] rounded-[0.625rem]"
            >
              <div className="relative flex flex-col gap-[0.625rem] justify-top items-left z-10 rounded-[0.625rem]">
                <div className="relative flex flex-col justify-center w-fit h-fit items-center bg-[#9A0000] p-[0.625rem] rounded-[0.3125rem]">
                  <p className="text-white">Upto 50% Off</p>
                </div>
                <h3 className="text-white">Weekly Rental Deal</h3>
                <p className="text-white max-w-[31.25rem]">Rent for 7 days and enjoy better daily rates with a reliable car of your choice.</p>
              </div>
            </GradientImage>

            <GradientImage
              src="/images/offers/island-explorer.jpg"
              alt="Airport Offer"
              direction="top"
              priority
              className="row-span-2 p-[1.5625rem] rounded-[0.625rem]"
            >
              <div className="relative flex flex-col gap-[0.625rem] justify-top items-left z-10 rounded-[0.625rem]">
                <div className="relative flex flex-col justify-center w-fit h-fit items-center bg-[#9A0000] p-[0.625rem] rounded-[0.3125rem]">
                  <p className="text-white">Free 100KM included</p>
                </div>
                <h3 className="text-white">Island Explorer Package</h3>
                <p className="text-white max-w-[31.25rem]">Discover more of Sri Lanka with flexible rentals and special rates for longer journeys.</p>
              </div>
            </GradientImage>

            <GradientImage
              src="/images/offers/weekend-gateway.jpg"
              alt="Airport Offer"
              direction="top"
              priority
              className="row-span-2 p-[1.5625rem] rounded-[0.625rem]"
            >
              <div className="relative flex flex-col gap-[0.625rem] justify-top items-left z-10 rounded-[0.625rem]">
                <div className="relative flex flex-col justify-center w-fit h-fit items-center bg-[#9A0000] p-[0.625rem] rounded-[0.3125rem]">
                  <p className="text-white">Upto 60% Off</p>
                </div>
                <h3 className="text-white">Weekend Getaway Offer</h3>
                <p className="text-white max-w-[31.25rem]">Enjoy a quick escape with special rates on short-term car rentals.</p>
              </div>
            </GradientImage>




          </div>

          <div className="flex flex-row gap-[1.5625rem] items-center">
            <p className="text-black w-fit whitespace-nowrap">{t('offers_section.cta_line')}</p>
            <div className='h-[1px] w-full bg-[#6B6B6B]'></div>
            <Button variant="primary">{t('offers_section.cta_button_text')}</Button>

          </div>
          
        </div>
      </div>

      {/*Fleet Section */}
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

      </>
  );
}
