import { asc } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { faqs, type LocalizedText } from "@/db/schema";
import FAQList, { FAQItem } from "./FAQList";

export default async function FAQSection() {
    const locale = (await getLocale()) as keyof LocalizedText;
    const t = await getTranslations("home_page.faq_section");

    const allFaqs = await db
        .select()
        .from(faqs)
        .orderBy(asc(faqs.createdAt));

    if (allFaqs.length === 0) {
        return null;
    }

    const formattedFaqs: FAQItem[] = allFaqs.map((faq) => ({
        id: faq.id,
        question: faq.faqTitle?.[locale] || faq.faqTitle?.en || "",
        answer: faq.faqDescription?.[locale] || faq.faqDescription?.en || "",
    }));

    return (
        <section className="section relative">
            <div className="content-wrapper relative flex flex-col h-fit-content z-10 gap-[2.5rem] md:gap-[3.125rem] !py-[4rem] md:!py-[5rem]">
                <div className="flex flex-col md:flex-row relative justify-between gap-4">
                    <h2 className="text-black max-w-[28.125rem]">
                        {t('title')}
                    </h2>
                    <p className="text-black max-w-[27.5rem] !text-[1.125rem] md:!text-[1.25rem]">
                        {t('description')}
                    </p>
                </div>
                <div className="h-[1.5625rem]"></div>

                <FAQList items={formattedFaqs} />
            </div>
        </section>
    );
}
