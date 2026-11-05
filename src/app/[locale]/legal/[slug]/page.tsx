import fs from "node:fs/promises";
import path from "node:path";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import Footer from "@/components/common/Footer";
import Header from "@/components/common/header";

type LegalDocument = {
    title: string;
    lastUpdated?: string;
    sections: {
        heading: string;
        paragraphs?: string[];
        content?: string;
    }[];
};

async function getDocument(locale: string, slug: string): Promise<LegalDocument | null> {
    const filePath = path.join(process.cwd(), "src/content/legal", locale, `${slug}.json`);
    try {
        const fileContent = await fs.readFile(filePath, "utf-8");
        return JSON.parse(fileContent) as LegalDocument;
    } catch {
        try {
            const fallbackPath = path.join(process.cwd(), "src/content/legal", "en", `${slug}.json`);
            const fallbackContent = await fs.readFile(fallbackPath, "utf-8");
            return JSON.parse(fallbackContent) as LegalDocument;
        } catch {
            return null;
        }
    }
}

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string; locale: string }>;
}): Promise<Metadata> {
    const { slug, locale } = await params;
    const document = await getDocument(locale, slug);

    if (!document) {
        return {};
    }

    return {
        title: document.title,
    };
}

export default async function LegalDoc({
    params,
}: {
    params: Promise<{ slug: string; locale: string }>;
}) {
    const { slug, locale } = await params;

    const content = await getDocument(locale, slug);

    if (!content) {
        notFound();
    }

    return (
        <>
            <Header variant="black" />

            <div className="section relative py-5 md:py-5">
                <div className="content-wrapper relative z-10 flex h-fit-content flex-col justify-center gap-[1.5625rem] max-w-4xl mx-auto px-4">
                    <h1 className="text-3xl md:text-4xl font-semibold text-[#1A1A1A]">
                        {content.title}
                    </h1>

                    {content.lastUpdated && (
                        <p className="text-sm text-[#7A7A7A]">
                            Last updated: {content.lastUpdated}
                        </p>
                    )}

                    <div className="flex flex-col gap-8 mt-4">
                        {content.sections.map((section, index) => (
                            <section key={index} className="flex flex-col gap-3">
                                <h2 className="text-xl font-semibold text-[#1A1A1A]">
                                    {section.heading}
                                </h2>

                                {section.paragraphs && (
                                    <div className="flex flex-col gap-3">
                                        {section.paragraphs.map((paragraph, pIndex) => (
                                            <p key={pIndex} className="leading-7 text-[#4D4D4D]">
                                                {paragraph}
                                            </p>
                                        ))}
                                    </div>
                                )}

                                {section.content && (
                                    <p className="leading-7 whitespace-pre-line text-[#4D4D4D]">
                                        {section.content}
                                    </p>
                                )}
                            </section>
                        ))}
                    </div>
                </div>
            </div>

            <Footer />
        </>
    );
}