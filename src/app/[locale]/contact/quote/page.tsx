import { getTranslations } from "next-intl/server";

import QuotationForm from "@/components/sections/Contact/QuotationForm";
import Footer from "@/components/common/Footer";

export default async function Quote() {
    const t = await getTranslations("request_a_quotation_page");

    return (
        <>
            <section className="section relative">
                <div className="content-wrapper relative z-10 flex flex-col items-center justify-center gap-[1.5625rem] py-[3.125rem]">
                    <h1 className="text-center">{t("title")}</h1>
                    <p className="text-center !text-[1.125rem] text-[#666]">
                        {t("contact_form.description")}
                    </p>

                    <QuotationForm />
                </div>
            </section>
            <Footer />
        </>
    );
}
