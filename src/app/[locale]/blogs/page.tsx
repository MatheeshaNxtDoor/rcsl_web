import type { Metadata } from "next";
import { desc, eq, isNull, or } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import Header from "@/components/common/header";
import Footer from "@/components/common/Footer";
import BlogCard from "@/components/common/BlogCard";
import { db } from "@/db";
import { blogs, type LocalizedText } from "@/db/schema";

interface BlogsPageProps {
    params: Promise<{
        locale: string;
    }>;
}

export async function generateMetadata({
    params,
}: BlogsPageProps): Promise<Metadata> {
    const { locale } = await params;
    const t = await getTranslations({ locale, namespace: "home_page.blogs_section" });

    const title = `${t("title")} | RCSL Blog`;
    const description = t("description");

    return {
        title,
        description,
        openGraph: {
            title,
            description,
            locale,
            type: "website",
            images: [
                {
                    url: "/images/offers/island-explorer.jpg",
                    alt: title,
                },
            ],
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: ["/images/offers/island-explorer.jpg"],
        },
    };
}

export default async function BlogsPage() {
    const locale = (await getLocale()) as keyof LocalizedText;
    const t = await getTranslations("home_page.blogs_section");

    const allBlogs = await db
        .select()
        .from(blogs)
        .where(or(isNull(blogs.hidden), eq(blogs.hidden, false)))
        .orderBy(desc(blogs.createdAt));

    return (
        <>
            <Header variant="black" />

            <main className="section relative">
                <div className="content-wrapper relative flex flex-col h-fit-content z-10 gap-[3.125rem] !pt-[7rem] md:!pt-[8.5rem] !pb-[6rem]">
                    {/* Page Header */}
                    <div className="relative flex flex-col md:flex-row justify-between items-start w-full gap-4">
                        <h1 className="text-black max-w-[28.125rem] text-[2.25rem] md:text-[2.75rem] font-semibold leading-[120%] tracking-tight">
                            {t("title")}
                        </h1>
                        <p className="text-black max-w-[28.125rem] !text-[1.125rem] md:!text-[1.25rem] leading-[150%]">
                            {t("description")}
                        </p>
                    </div>

                    <div className="min-w-[1.25rem] min-h-[1.25rem] max-w-[1.25rem]"></div>

                    {/* All Blogs Grid (2 posts on each row) */}
                    {allBlogs.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-[5rem] text-center">
                            <p className="text-[#7A7A7A] text-[1.125rem]">
                                No blog posts published yet. Check back soon!
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-[1.875rem] gap-y-[2.5rem] w-full">
                            {allBlogs.map((item) => {
                                const title =
                                    item.blogTitle?.[locale] || item.blogTitle?.en || "";
                                const shortDescription =
                                    item.blogShortDescription?.[locale] ||
                                    item.blogShortDescription?.en ||
                                    "";

                                return (
                                    <BlogCard
                                        key={item.id}
                                        title={title}
                                        shortDescription={shortDescription}
                                        bannerImage={item.bannerImage}
                                        slug={item.blogSlug}
                                        locale={locale}
                                        category={item.category}
                                        createdAt={item.createdAt}
                                    />
                                );
                            })}
                        </div>
                    )}
                </div>
            </main>

            <Footer />
        </>
    );
}
