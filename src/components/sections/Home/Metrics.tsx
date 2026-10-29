import { getTranslations } from "next-intl/server";

export default async function Metrics() {
    const t = await getTranslations("home_page.metrics_section");

    return (
        <div className="section relative overflow-hidden">
            <div className="content-wrapper relative z-10 flex h-fit flex-col gap-8 sm:gap-10 lg:gap-[3.125rem]">
                <div className="headings-wrapper">
                    <h2 className="text-black max-w-[28.125rem]">
                        {t("title")}
                    </h2>
                    <p className="text-black max-w-[28.125rem] !text-[1.25rem]">
                        {t("description")}
                    </p>
                </div>

                <div className="h-5 w-5"></div>

                <div className="relative grid w-full grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4 lg:aspect-[1340/250] lg:gap-[1.5625rem]">
                    <div className="flex min-h-[10rem] w-full flex-col items-start justify-between rounded-[0.625rem] bg-[#F2F2F2] p-5 sm:min-h-[12rem] sm:p-6 lg:h-full">
                        <p className="w-fit text-black !text-[1.75rem] !font-medium sm:!text-[2.1rem] lg:!text-[2.471875rem]">
                            {t("metric_values.int_travellers.title")}
                        </p>
                        <p className="metrics-value text-black">
                            {t("metric_values.int_travellers.value")}
                        </p>
                    </div>

                    <div className="flex min-h-[10rem] w-full flex-col items-start justify-between rounded-[0.625rem] bg-[#F2F2F2] p-5 sm:min-h-[12rem] sm:p-6 lg:h-full">
                        <p className="text-black !text-[1.75rem] !font-medium sm:!text-[2.1rem] lg:!text-[2.471875rem]">
                            {t("metric_values.coporate_clients.title")}
                        </p>
                        <p className="metrics-value text-black">
                            {t("metric_values.coporate_clients.value")}
                        </p>
                    </div>

                    <div className="flex min-h-[10rem] w-full flex-col items-start justify-between rounded-[0.625rem] bg-[#F2F2F2] p-5 sm:min-h-[12rem] sm:p-6 lg:h-full">
                        <p className="text-black lg:max-w-[9.8125rem] !text-[1.75rem] !font-medium sm:!text-[2.1rem] lg:!text-[2.471875rem]">
                            {t("metric_values.hotel_partners.title")}
                        </p>
                        <p className="metrics-value text-black">
                            {t("metric_values.hotel_partners.value")}
                        </p>
                    </div>

                    <div className="flex min-h-[10rem] w-full flex-col items-start justify-between rounded-[0.625rem] bg-[#F2F2F2] p-5 sm:min-h-[12rem] sm:p-6 lg:h-full">
                        <p className="text-black !text-[1.75rem] !font-medium sm:!text-[2.1rem] lg:!text-[2.471875rem]">
                            {t("metric_values.ngos.title")}
                        </p>
                        <p className="metrics-value text-black">
                            {t("metric_values.ngos.value")}
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
}
