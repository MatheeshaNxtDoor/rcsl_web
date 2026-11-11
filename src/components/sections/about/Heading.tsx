import { getTranslations } from "next-intl/server";

export default async function Heading() {
    const t = await getTranslations('about_us_page');

    return (
        <div className="section relative">
            <div className="content-wrapper flex flex-col">
                <h2 className="!text-center">{t('heading')}</h2>
            </div>
        </div>
    );
}