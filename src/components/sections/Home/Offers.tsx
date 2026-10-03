import { getTranslations } from "next-intl/server";

import GradientImage from "@/components/common/GradientImage";
import Button from "@/components/common/Button";

export default async function Offers() {
    const t = await getTranslations("home_page");

    return (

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


    );
}