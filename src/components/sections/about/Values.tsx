import { GraduationCap, Sprout, UserRoundGroup } from "lucide-react";
import { getTranslations } from "next-intl/server";

export default async function Values() {
    const t = await getTranslations("about_us_page.values");

    return (
        <div className="section relative overflow-hidden">
            <div className="content-wrapper flex w-full flex-col items-stretch justify-center gap-8 sm:gap-10 lg:flex-row lg:items-center lg:gap-[3.125rem]">
                {/* Text section */}
                <div className="flex w-full min-w-0 flex-col gap-[1.5625rem] lg:max-w-[28rem]">
                    <h2>{t("title")}</h2>

                    <p className="!text-[1.125rem] sm:!text-[1.25rem]">
                        {t("description")}
                    </p>
                </div>

                {/* Values cards */}
                <div className="w-full min-w-0">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-[1.5625rem]">
                        <div className="flex min-h-[10.9375rem] w-full flex-col items-center justify-center gap-5 rounded-[0.625rem] bg-[#F1F1F1] px-3 py-4">
                            <UserRoundGroup
                                className="h-16 w-16 sm:h-20 sm:w-20"
                                strokeWidth={1}
                                color="#601B59"
                            />

                            <p className="!text-center !text-[1.125rem] sm:!text-[1.25rem]">
                                {t("families")}
                            </p>
                        </div>

                        <div className="flex min-h-[10.9375rem] w-full flex-col items-center justify-center gap-5 rounded-[0.625rem] bg-[#F1F1F1] px-3 py-4">
                            <GraduationCap
                                className="h-16 w-16 sm:h-20 sm:w-20"
                                strokeWidth={1}
                                color="#601B59"
                            />

                            <p className="!text-center !text-[1.125rem] sm:!text-[1.25rem]">
                                {t("children")}
                            </p>
                        </div>

                        <div className="flex min-h-[10.9375rem] w-full flex-col items-center justify-center gap-5 rounded-[0.625rem] bg-[#F1F1F1] px-3 py-4 sm:col-span-2 sm:mx-auto sm:w-1/2">
                            <Sprout
                                className="h-16 w-16 sm:h-20 sm:w-20"
                                strokeWidth={1}
                                color="#601B59"
                            />

                            <p className="!text-center !text-[1.125rem] sm:!text-[1.25rem]">
                                {t("giving_back")}
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
