import { GraduationCap, Sprout, UserRoundGroup } from "lucide-react";
import { getTranslations } from "next-intl/server";

export default async function Values() {
    const t = await getTranslations('about_us_page.values');

    return (
        <div className="section relative">
            <div className="content-wrapper flex flex-row items-center justify-center gap-[3.125rem]">
                <div className="flex flex-col gap-[1.5625rem] ">
                    <h2>{t('title')}</h2>
                    <p className="!text-[1.25rem]">{t('description')}</p>
                </div>
                <div className="flex flex-col gap-[1.5625rem] w-full h-fit-content">
                    <div className="grid grid-cols-4 grid-rows-2 gap-[1.5625rem]">
                        <div className="flex flex-col gap-[1.5625rem] col-span-2 min-h-[10.9375rem] px-[0.625rem] w-full py-[0.625rem] bg-[#F1F1F1] rounded-[0.625rem] items-center justify-center">
                            <UserRoundGroup width={100} height={65} strokeWidth={1} />
                            <p className="!text-[1.25rem] !text-center">{t('families')}</p>
                        </div>
                        <div className="flex flex-col gap-[1.5625rem] col-span-2 px-[0.625rem] min-h-[10.9375rem] w-full py-[0.625rem] bg-[#F1F1F1] rounded-[0.625rem] items-center justify-center">
                            <GraduationCap width={100} height={65} strokeWidth={1} />
                            <p className="!text-[1.25rem] !text-center" >{t('children')}</p>
                        </div>
                        <div className="col-span-1"></div>
                        <div className="flex flex-col gap-[1.5625rem] col-span-2 px-[0.625rem] min-h-[10.9375rem] w-full py-[0.625rem] bg-[#F1F1F1] rounded-[0.625rem] items-center justify-center">
                            <Sprout width={100} height={65} strokeWidth={1} />
                            <p className="!text-[1.25rem] !text-center">{t('giving_back')}</p>
                        </div>
                        <div className="col-span-1"></div>
                    </div>
                </div>
            </div>
        </div>
    );
}