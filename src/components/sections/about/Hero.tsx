import { getTranslations } from "next-intl/server";

import GradientImage from "@/components/common/GradientImage";


export const dynamic = 'force-dynamic';

export default async function Hero() {
    const t = await getTranslations("about_us_page.hero");

    return (
        <section className="section relative">
            {/* Hero Content */}
            <div className="content-wrapper relative z-11 flex h-[80vh] flex-col justify-center gap-[1.5625rem]">
                <h1 className="text-white max-w-[41.5625rem]">
                    {t('title')}
                </h1>

                <p className=" text-white mb-[3.125rem] !text-[1.5rem] max-w-[41.5625rem]">
                    {t('subtitle')}
                </p>
            </div>

            {/* Hero Background */}
            <GradientImage
                src="/images/common/about-hero.jpg"
                alt="Hero Background"
                direction="left"
                priority
                absolute
            />
        </section>
    );
}