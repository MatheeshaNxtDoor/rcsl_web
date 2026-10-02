import {getTranslations} from 'next-intl/server';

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
        />
      </div>

      {/* Offers Section */}
      <div className="section relative">
        <div className="content-wrapper relative flex flex-col h-screen  z-10 max-h-[100vh] gap-[3.125rem]">
          <div className="flex flexo-row justify-between">
              <h2 className="text-black max-w-[28.125rem]"> {t('offers_section.title')} </h2>
              <p className="text-black max-w-[27.5rem]"> {t('offers_section.description')} </p>
          </div>
          <div className="flex flex-row gap-[1.5625rem] items-center">
            <p className="text-black w-fit whitespace-nowrap">{t('offers_section.cta_line')}</p>
            <div className='h-[1px] w-full bg-[#6B6B6B]'></div>
            <Button variant="primary">{t('offers_section.cta_button_text')}</Button>

          </div>
          
        </div>
      </div>
      </>
  );
}
