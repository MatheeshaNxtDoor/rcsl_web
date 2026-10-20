import { getTranslations } from "next-intl/server"
import Image from "next/image";

export default async function Features() {

    const t = await getTranslations('business_page.features_section')
    return (
        <div className="section relative">
            <div className="content-wrapper relative z-11 flex h-fit-content flex-col gap-[3.125rem]">
                <div className="relative flex flex-row justify-between items-top w-full">
                    <h2 className="text-black max-w-[28.125rem]">{t('title')}</h2>
                    <p className="text-black max-w-[28.125rem] !text-[1.25rem]">{t('description')}</p>
                </div>
                <div className="w-[1.5625rem] h-[1.5625rem]"></div>
                <div className="grid grid-cols-6 grid-rows-3 gap-[1.5625rem]">


                    <div className="col-span-2 row-span-2 flex flex-col gap-[1.5625rem] items-center justify-center min-h-[26.8125rem] border border-[#D9D9D9] rounded-[0.625rem]">
                        <Image
                            src="/images/features/calendar.png"
                            alt="Flexible Rental Terms"
                            width={209}
                            height={105}
                            className="w-[13.0625rem] h-[9.375rem] object-contain"
                        />
                        <div className="flex flex-col justify-center items-center gap-[0.625rem] max-w-[23.625rem]">
                            <h4 className="!text-center">{t('content.flexible_rental_terms.title')}</h4>
                            <p className="!text-center">{t('content.flexible_rental_terms.description')}</p>
                        </div>
                    </div>
                    <div className="col-span-2 row-span-2 flex flex-col gap-[1.5625rem] items-center justify-center min-h-[26.8125rem] border border-[#D9D9D9] rounded-[0.625rem]">
                        <Image
                            src="/images/features/tag.png"
                            alt="Business Ready Rates"
                            width={209}
                            height={105}
                            className="w-[13.0625rem] h-[9.375rem] object-contain"
                        />
                        <div className="flex flex-col justify-center items-center gap-[0.625rem] max-w-[23.625rem]">
                            <h4 className="!text-center">{t('content.business_ready_rates.title')}</h4>
                            <p className="!text-center">{t('content.business_ready_rates.description')}</p>
                        </div>
                    </div>
                    <div className="col-span-2 row-span-2 flex flex-col gap-[1.5625rem] items-center justify-center min-h-[26.8125rem] border border-[#D9D9D9] rounded-[0.625rem]">
                        <Image
                            src="/images/features/support.png"
                            alt="Dedicated Support"
                            width={209}
                            height={105}
                            className="w-[13.0625rem] h-[9.375rem] object-contain"
                        />
                        <div className="flex flex-col justify-center items-center gap-[0.625rem] max-w-[23.625rem]">
                            <h4 className="!text-center">{t('content.dedicated_support.title')}</h4>
                            <p className="!text-center">{t('content.dedicated_support.description')}</p>
                        </div>
                    </div>

                    <div className="col-span-3 row-span-1 flex flex-row gap-[1.5625rem] items-center justify-center border border-[#D9D9D9] rounded-[0.625rem]">
                        <Image
                            src="/images/features/booking.png"
                            alt="Online Check-in"
                            width={209}
                            height={105}
                            className="w-[13.0625rem] h-[9.375rem] object-contain"
                        />
                        <div className="flex flex-col justify-center gap-[0.625rem] max-w-[23.625rem]">
                            <h4 className="">{t('content.online_checkin.title')}</h4>
                            <p className="">{t('content.online_checkin.description')}</p>
                        </div>
                    </div>

                    <div className="col-span-3 row-span-1 flex flex-row gap-[1.5625rem] items-center justify-center border border-[#D9D9D9] rounded-[0.625rem]">
                        <Image
                            src="/images/features/invoice.png"
                            alt="E-Invoicing"
                            width={209}
                            height={105}
                            className="w-[13.0625rem] h-[9.375rem] object-contain"
                        />
                        <div className="flex flex-col justify-center gap-[0.625rem] max-w-[23.625rem]">
                            <h4 className="">{t('content.e_invoicing.title')}</h4>
                            <p className="">{t('content.e_invoicing.description')}</p>
                        </div>
                    </div>


                </div>
            </div>
        </div>
    )
}