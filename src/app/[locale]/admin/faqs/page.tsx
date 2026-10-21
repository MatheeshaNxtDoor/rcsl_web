import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { faqs } from "@/db/schema";
import FaqsManager, { FaqItem } from "@/components/sections/Admin/FaqsManager";

export const metadata: Metadata = {
    title: "FAQs Management",
};

export default async function AdminFaqsPage() {
    const rawFaqs = await db
        .select()
        .from(faqs)
        .orderBy(desc(faqs.createdAt));

    const initialFaqs: FaqItem[] = rawFaqs.map((item) => ({
        id: item.id,
        faqTitle: item.faqTitle,
        faqDescription: item.faqDescription,
        createdAt: item.createdAt,
    }));

    return (
        <div className="flex flex-col gap-[1.875rem]">
            <div>
                <h1 className="text-[1.75rem] font-semibold text-[#1A1A1A]">
                    FAQs Management
                </h1>
                <p className="text-[0.9375rem] text-[#7A7A7A]">
                    Manage frequently asked questions, guidelines, and policies across English, French, and Russian.
                </p>
            </div>

            <FaqsManager initialFaqs={initialFaqs} />
        </div>
    );
}
