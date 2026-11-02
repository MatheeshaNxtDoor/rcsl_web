import { getTranslations } from "next-intl/server";
import GradientImage from "./GradientImage";
import Button from "@/components/common/Button";

export default async function CTA() {
    const t = await getTranslations("cta")
    return (
        <div className="section relative">
            <div className="content-wrapper relative flex flex-col h-fit-content z-10">
                <div className="relative h-[29.6875rem]">
                    <GradientImage
                        src="/images/cta/cta-image.png"
                        alt="CTA Background"
                        direction="left"
                        priority
                        className="p-[1.5625rem] rounded-[0.625rem] h-full flex flex-col gap-[1.5625rem]">

                        <div className="relative flex flex-col gap-[1.5625rem] items-left justify-top max-w-[41.5625rem]">
                            <h2 className="text-white">{t('title')}</h2>
                            <p className="text-white max-w-[27.25rem]">{t('description')}</p>
                            <a href="/reserve">
                                <Button variant="primary">{t("cta_button_text")}</Button>
                            </a>
                        </div>

                    </GradientImage>
                </div>
            </div>
        </div>
    )
}