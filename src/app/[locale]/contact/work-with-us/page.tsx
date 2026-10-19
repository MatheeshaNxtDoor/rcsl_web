import { getTranslations } from "next-intl/server";

import ContactForm from "@/components/sections/Contact/WorkWithUsForm";
import Footer from "@/components/common/Footer"
import Header from "@/components/common/header";

export default async function Contact() {

    const t = await getTranslations('work_with_us_page')

    return (
        <>
            <Header variant="black" />
            <div className="section relative">
                <div className="content-wrapper relative z-10 flex h-fit-content flex-col justify-center gap-[1.5625rem]">
                    <div className="relative flex flex-col justify-center items-center gap-[1.5625rem]">
                        <h1>{t('contact_form.title')}</h1>
                        <p>{t('contact_form.description')}</p>
                    </div>

                    <ContactForm />


                </div>
            </div>
            <Footer />
        </>
    );

} 