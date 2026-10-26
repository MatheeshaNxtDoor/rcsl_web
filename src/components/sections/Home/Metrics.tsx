import { getTranslations } from "next-intl/server";

export default async function Metrics() {
    const t = await getTranslations("home_page.metrics_section")

    return (
        <div className="section relative">
            <div className="content-wrapper relative flex flex-col h-fit-content z-10 gap-[3.125rem]">

                <div className="relative flex flex-row justify-between items-top w-full">
                    <h2 className="text-black max-w-[28.125rem]">{t('title')}</h2>
                    <p className="text-black max-w-[28.125rem] !text-[1.25rem]">{t('description')}</p>
                </div>

                <div className="min-w-[1.25rem] min-h-[1.25rem] max-w-[1.25rem]"></div>

                <div className="relative grid grid-cols-4 w-full aspect-[1340/250] gap-[1.5625rem]">
                    <div className="col-span-1 w-full h-full flex flex-col justify-between items-left bg-[#F2F2F2] rounded-[0.625rem] p-[1.5625rem] ">
                        <p className="text-black !text-[2.471875rem] !font-medium">{t('metric_values.int_travellers.title')}</p>
                        <p className="text-black metrics-value">{t('metric_values.int_travellers.value')}</p>
                    </div>
                    <div className="col-span-1 w-full h-full flex flex-col justify-between items-left bg-[#F2F2F2] rounded-[0.625rem] p-[1.5625rem] ">
                        <p className="text-black !text-[2.471875rem] !font-medium">{t('metric_values.coporate_clients.title')}</p>
                        <p className="text-black metrics-value">{t('metric_values.coporate_clients.value')}</p>
                    </div>
                    <div className="col-span-1 w-full h-full flex flex-col justify-between items-left bg-[#F2F2F2] rounded-[0.625rem] p-[1.5625rem] ">
                        <p className="text-black !text-[2.471875rem] !font-medium max-w-[9.8125rem]">{t('metric_values.hotel_partners.title')}</p>
                        <p className="text-black metrics-value">{t('metric_values.hotel_partners.value')}</p>
                    </div>
                    <div className="col-span-1 w-full h-full flex flex-col justify-between items-left bg-[#F2F2F2] rounded-[0.625rem] p-[1.5625rem] ">
                        <p className="text-black !text-[2.471875rem] !font-medium">{t('metric_values.ngos.title')}</p>
                        <p className="text-black metrics-value">{t('metric_values.ngos.value')}</p>
                    </div>
                </div>


            </div>
        </div>
    )
}