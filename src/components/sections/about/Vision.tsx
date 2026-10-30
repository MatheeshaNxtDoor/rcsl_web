import { getTranslations } from "next-intl/server";
import Image from "next/image";

export default async function Vision() {
    const t = await getTranslations('about_us_page.vision');

    return (
        <div className="section relative">
            <div className="content-wrapper flex flex-col lg:flex-row gap-[3.125rem] md:flex md:flex-col">
                <div className="grid grid-cols-6 grid-rows-5 gap-[1.5625rem] lg:w-full lg:min-h-[35.0625rem] aspect-[645/561]">
                    <div className="relative col-span-3 row-span-3 rounded-[0.625rem] overflow-hidden w-full h-full">
                        <Image
                            src="/images/otherimgs/boats.jpg"
                            alt="Boats in Sri Lanka"
                            fill
                            sizes="(max-width: 1024px) 50vw, 30vw"
                            className="object-cover"
                        />
                    </div>
                    <div className="relative col-span-2 row-span-2 rounded-[0.625rem] overflow-hidden w-full h-full">
                        <Image
                            src="/images/otherimgs/galle.jpg"
                            alt="Galle Fort Sri Lanka"
                            fill
                            sizes="(max-width: 1024px) 33vw, 20vw"
                            className="object-cover"
                        />
                    </div>
                    <div className="relative col-span-3 row-span-3 rounded-[0.625rem] overflow-hidden w-full h-full">
                        <Image
                            src="/images/otherimgs/yala.jpg"
                            alt="Yala National Park"
                            fill
                            sizes="(max-width: 1024px) 50vw, 30vw"
                            className="object-cover"
                        />
                    </div>
                    <div></div>
                    <div className="relative col-span-2 row-span-2 rounded-[0.625rem] overflow-hidden w-full h-full">
                        <Image
                            src="/images/otherimgs/sigiriya.jpg"
                            alt="Sigiriya Rock Fortress"
                            fill
                            sizes="(max-width: 1024px) 33vw, 20vw"
                            className="object-cover"
                        />
                    </div>
                </div>

                <div className="w-full flex flex-col gap-[3.125rem] justify-center">
                    <div className="flex flex-col gap-[1.5625rem]">
                        <h3>{t('mission_title')}</h3>
                        <p className="!text-[1.25rem]">{t('mission_description')}</p>
                    </div>
                    <div className="flex flex-col gap-[1.5625rem]">
                        <h3>{t('vision_title')}</h3>
                        <p className="!text-[1.25rem]">{t('vision_description')}</p>
                    </div>

                </div>
            </div>
        </div>
    )
}