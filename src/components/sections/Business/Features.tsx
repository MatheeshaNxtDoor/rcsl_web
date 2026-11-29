import { getTranslations } from "next-intl/server";

export default async function Features() {
    const t = await getTranslations("business_page.features_section");

    return (
        <div className="section relative overflow-hidden">
            <div className="content-wrapper relative z-11 flex h-fit flex-col gap-[3.125rem] px-4 sm:px-6 lg:px-0">
                <div className="headings-wrapper">
                    <h2 className="text-black max-w-[28.125rem]">{t("title")}</h2>
                    <p className="text-black max-w-[28.125rem] !text-[1.25rem]">{t("description")}</p>
                </div>
                <div className="h-[1.5625rem] w-[1.5625rem]"></div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-6 lg:grid-rows-3 lg:gap-[1.5625rem]">
                    <div className="flex min-h-[20rem] min-w-0 flex-col items-center justify-center gap-5 rounded-[0.625rem] border border-[#D9D9D9] p-6 sm:min-h-[22rem] lg:col-span-2 lg:row-span-2 lg:min-h-[24rem]">
                        <img
                            src="https://website-files.dayarathna.me/rcsl/features/date.png"
                            alt="Flexible Rental Terms"
                            width={120}
                            height={120}
                            className="h-auto w-[clamp(5rem,18vw,7.5rem)] object-contain"
                        />
                        <div className="flex max-w-[23.625rem] flex-col items-center justify-center gap-[0.625rem]">
                            <h4 className="!text-center">{t("content.flexible_rental_terms.title")}</h4>
                            <p className="!text-center">{t("content.flexible_rental_terms.description")}</p>
                        </div>
                    </div>

                    <div className="flex min-h-[20rem] min-w-0 flex-col items-center justify-center gap-5 rounded-[0.625rem] border border-[#D9D9D9] p-6 sm:min-h-[22rem] lg:col-span-2 lg:row-span-2 lg:min-h-[24rem]">
                        <img
                            src="https://website-files.dayarathna.me/rcsl/features/pricetag.png"
                            alt="Business Ready Rates"
                            width={120}
                            height={120}
                            className="h-auto w-[clamp(5rem,18vw,7.5rem)] object-contain"
                        />
                        <div className="flex max-w-[23.625rem] flex-col items-center justify-center gap-[0.625rem]">
                            <h4 className="!text-center">{t("content.business_ready_rates.title")}</h4>
                            <p className="!text-center">{t("content.business_ready_rates.description")}</p>
                        </div>
                    </div>

                    <div className="flex min-h-[20rem] min-w-0 flex-col items-center justify-center gap-5 rounded-[0.625rem] border border-[#D9D9D9] p-6 sm:min-h-[22rem] lg:col-span-2 lg:row-span-2 lg:min-h-[24rem]">
                        <img
                            src="https://website-files.dayarathna.me/rcsl/features/help-desk.png"
                            alt="Dedicated Support"
                            width={120}
                            height={120}
                            className="h-auto w-[clamp(5rem,18vw,7.5rem)] object-contain"
                        />
                        <div className="flex max-w-[23.625rem] flex-col items-center justify-center gap-[0.625rem]">
                            <h4 className="!text-center">{t("content.dedicated_support.title")}</h4>
                            <p className="!text-center">{t("content.dedicated_support.description")}</p>
                        </div>
                    </div>

                    <div className="flex min-w-0 flex-col items-center justify-center gap-5 rounded-[0.625rem] border border-[#D9D9D9] p-6 sm:col-span-2 lg:col-span-3 lg:flex-row lg:gap-[1.5625rem]">
                        <img
                            src="https://website-files.dayarathna.me/rcsl/features/computer.png"
                            alt="Online Check-in"
                            width={120}
                            height={120}
                            className="h-auto w-[clamp(5rem,16vw,7.5rem)] shrink-0 object-contain"
                        />
                        <div className="flex max-w-[23.625rem] flex-col justify-center gap-[0.625rem] text-center lg:text-left">
                            <h4>{t("content.online_checkin.title")}</h4>
                            <p>{t("content.online_checkin.description")}</p>
                        </div>
                    </div>

                    <div className="flex min-w-0 flex-col items-center justify-center gap-5 rounded-[0.625rem] border border-[#D9D9D9] p-6 sm:col-span-2 lg:col-span-3 lg:flex-row lg:gap-[1.5625rem]">
                        <img
                            src="https://website-files.dayarathna.me/rcsl/features/payment-approved.png"
                            alt="E-Invoicing"
                            width={120}
                            height={120}
                            className="h-auto w-[clamp(5rem,16vw,7.5rem)] shrink-0 object-contain"
                        />
                        <div className="flex max-w-[23.625rem] flex-col justify-center gap-[0.625rem] text-center lg:text-left">
                            <h4>{t("content.e_invoicing.title")}</h4>
                            <p>{t("content.e_invoicing.description")}</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
