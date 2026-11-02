import { getTranslations } from "next-intl/server";

import { MessageCircleText, ShieldCheck, CircleX, HandHeart } from "lucide-react"

export default async function Info() {
    const t = await getTranslations('home_page.info_section')

    return (
        <div className="section relative">
            <div className="content-wrapper !py-[5rem] relative flex flex-col h-fit-content z-10 gap-[3.125rem]">
                <div className="grid grid-cols-1 lg:grid-cols-3 justify-between items-center relative gap-[2rem]">

                    <div className="relative flex flex-row gap-[1.5rem] items-center">
                        <HandHeart size={64} color="#601B59" />
                        <div className="flex flex-col gap-[0.625rem]">
                            <h5>{t('support.title')}</h5>
                            <p>{t('support.description')}</p>
                        </div>
                    </div>


                    <div className="relative flex flex-row gap-[1.5rem] items-center">
                        <ShieldCheck size={64} color="#601B59" />
                        <div className="flex flex-col gap-[0.625rem]">
                            <h5>{t('insurance.title')}</h5>
                            <p>{t('insurance.description')}</p>
                        </div>
                    </div>

                    <div className="relative flex flex-row gap-[1.5rem] items-center">
                        <CircleX size={64} color="#601B59" />
                        <div className="flex flex-col gap-[0.625rem]">
                            <h5>{t('cancellation.title')}</h5>
                            <p>{t('cancellation.description')}</p>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    )
}