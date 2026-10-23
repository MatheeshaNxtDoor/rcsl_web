import { desc, eq, or, isNull } from "drizzle-orm";
import { getLocale, getTranslations } from "next-intl/server";
import { db } from "@/db";
import { blogs, type LocalizedText } from "@/db/schema";
import BlogCard from "@/components/common/BlogCard";
import Button from "@/components/common/Button";

export default async function Blogs() {
    const locale = (await getLocale()) as keyof LocalizedText;
    const t = await getTranslations("home_page.blogs_section");

    const allBlogs = await db
        .select()
        .from(blogs)
        .where(or(isNull(blogs.hidden), eq(blogs.hidden, false)))
        .orderBy(desc(blogs.createdAt))
        .limit(4);

    if (allBlogs.length === 0) {
        return null;
    }

    return (
        <section className="section relative">
            <div className="content-wrapper relative flex flex-col h-fit-content z-10 gap-[3.125rem]">
                {/* Section Header */}
                <div className="relative flex flex-col md:flex-row justify-between items-start w-full gap-4">
                    <h2 className="text-black max-w-[28.125rem]">{t("title")}</h2>
                    <p className="text-black max-w-[28.125rem] !text-[1.125rem] md:!text-[1.25rem]">
                        {t("description")}
                    </p>
                </div>

                <div className="min-w-[1.25rem] min-h-[1.25rem] max-w-[1.25rem]"></div>

                {/* 2 blog posts on each row (Limit 4) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-[1.875rem] gap-y-[2.5rem] w-full">
                    {allBlogs.map((item) => {
                        const title = item.blogTitle?.[locale] || item.blogTitle?.en || "";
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

                <div className="flex flex-row gap-[1.5625rem] items-center">
                    <p className="text-black w-fit whitespace-nowrap">{t('cta_line')}</p>
                    <div className='h-[1px] w-full bg-[#6B6B6B]'></div>
                    <a href="/blogs">
                        <Button variant="primary" >{t('cta_button_text')}</Button>
                    </a>

                </div>
            </div>
        </section>
    );
}