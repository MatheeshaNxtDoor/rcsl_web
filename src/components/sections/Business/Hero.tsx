import Button from "@/components/common/Button";
import GradientImage from "@/components/common/GradientImage";
import { getTranslations } from "next-intl/server";

export default async function Hero() {
    const t = await getTranslations('business_page.hero_section')

    return (
        <section className="section relative">
            <div className="content-wrapper relative z-11 flex h-fit-content h-screen justify-center flex-col gap-[1.5625rem]">
                <h1 className="text-white max-w-[35rem]">{t('title')}</h1>
                <p className="text-white max-w-[30rem]">{t('description')}</p>
                <div className="flex flex-row relative gap-[1.5625rem]">
                    <a href="/contact/quote">
                        <Button
                            variant="primary"
                        >
                            {t('cta_button_text_for_quote')}
                        </Button>
                    </a>
                    <a href="/reserve">
                        <Button
                            variant="secondary"
                        >
                            {t('cta_button_for_booking')}
                        </Button>
                    </a>
                </div>
            </div>
            <GradientImage
                src="/images/cta/cta-image.png"
                alt="Hero Background"
                direction="left"
                priority
                absolute
            />
        </section>
    )
}