import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq, isNull, ne, or } from "drizzle-orm";
import { ArrowLeft, Calendar, Tag } from "lucide-react";
import Header from "@/components/common/header";
import Footer from "@/components/common/Footer";
import Button from "@/components/common/Button";
import BlogCard from "@/components/common/BlogCard";
import { db } from "@/db";
import { blogs, type LocalizedText } from "@/db/schema";

export const revalidate = 3600;

interface BlogPageProps {
    params: Promise<{
        locale: string;
        slug: string;
    }>;
}

export async function generateMetadata({
    params,
}: BlogPageProps): Promise<Metadata> {
    const { locale, slug } = await params;
    const loc = locale as keyof LocalizedText;

    const [post] = await db
        .select()
        .from(blogs)
        .where(
            and(
                eq(blogs.blogSlug, slug),
                or(isNull(blogs.hidden), eq(blogs.hidden, false))
            )
        )
        .limit(1);

    if (!post) {
        return {
            title: "Article Not Found | RCSL",
        };
    }

    const title = post.blogTitle?.[loc] || post.blogTitle?.en || "Blog Post";
    const description =
        post.blogShortDescription?.[loc] ||
        post.blogShortDescription?.en ||
        "";

    return {
        title: `${title} | RCSL`,
        description,
        openGraph: {
            title,
            description,
            type: "article",
            images: post.bannerImage ? [{ url: post.bannerImage }] : [],
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: post.bannerImage ? [post.bannerImage] : [],
        },
    };
}

export default async function SingleBlogPage({ params }: BlogPageProps) {
    const { locale, slug } = await params;
    const loc = locale as keyof LocalizedText;

    const [post] = await db
        .select()
        .from(blogs)
        .where(
            and(
                eq(blogs.blogSlug, slug),
                or(isNull(blogs.hidden), eq(blogs.hidden, false))
            )
        )
        .limit(1);

    if (!post) {
        notFound();
    }

    const otherBlogs = await db
        .select()
        .from(blogs)
        .where(
            and(
                ne(blogs.id, post.id),
                or(isNull(blogs.hidden), eq(blogs.hidden, false))
            )
        )
        .orderBy(desc(blogs.createdAt))
        .limit(2);

    const title = post.blogTitle?.[loc] || post.blogTitle?.en || "";
    const content =
        post.blogDescription?.[loc] || post.blogDescription?.en || "";
    const shortDesc =
        post.blogShortDescription?.[loc] ||
        post.blogShortDescription?.en ||
        "";
    const ctaText =
        post.ctaButtonText?.[loc] || post.ctaButtonText?.en || "Book Now";

    const localeMap: Record<string, string> = {
        ru: "ru-RU",
        fr: "fr-FR",
        de: "de-DE",
        tr: "tr-TR",
        zh: "zh-CN",
        hi: "hi-IN",
        ja: "ja-JP",
        it: "it-IT",
        pl: "pl-PL",
    };
    const formattedDate = post.createdAt
        ? new Date(post.createdAt).toLocaleDateString(
            localeMap[locale] || "en-US",
            {
                year: "numeric",
                month: "long",
                day: "numeric",
            }
        )
        : null;

    return (
        <>
            <Header variant="black" />

            <main className="section relative">
                <div className="content-wrapper relative flex flex-col h-fit-content z-10 !pt-[7rem] md:!pt-[8.5rem] !pb-[5rem] max-w-[56rem] mx-auto">
                    {/* Back Link */}
                    <Link
                        href={`/${locale}`}
                        className="inline-flex items-center gap-[0.5rem] text-[0.875rem] font-medium text-[#7A7A7A] hover:text-[#601B59] transition-colors mb-[1.75rem] w-fit group"
                    >
                        <ArrowLeft
                            size={16}
                            className="transition-transform group-hover:-translate-x-1"
                        />
                        <span>Back to Home</span>
                    </Link>

                    {/* Metadata Header */}
                    <div className="flex flex-wrap items-center gap-[1rem] text-[0.875rem] text-[#7A7A7A] mb-[1rem]">
                        {post.category && (
                            <span className="inline-flex items-center gap-[0.375rem] rounded-full border border-[#F0E5EF] px-[0.75rem] py-[0.25rem] font-semibold text-[#601B59]">
                                <Tag size={13} />
                                {post.category}
                            </span>
                        )}
                        {formattedDate && (
                            <span className="inline-flex items-center gap-[0.375rem]">
                                <Calendar size={14} />
                                {formattedDate}
                            </span>
                        )}
                    </div>

                    {/* Title */}
                    <h1 className="text-black text-[2.25rem] md:text-[3rem] font-bold leading-[120%] tracking-tight">
                        {title}
                    </h1>

                    {/* Excerpt / Lead */}
                    {shortDesc && (
                        <p className="text-[#555] text-[1.125rem] md:text-[1.25rem] leading-[160%] mt-[1.25rem] font-normal border-l-2 border-[#601B59] pl-[1rem]">
                            {shortDesc}
                        </p>
                    )}

                    {/* Banner Image */}
                    {post.bannerImage && (
                        <div className="relative w-full aspect-[16/9] overflow-hidden rounded-[1rem] bg-[#EDEDED] my-[2.5rem]">
                            <img
                                src={
                                    post.bannerImage.startsWith("/images/")
                                        ? post.bannerImage.replace("/images/", "https://website-files.dayarathna.me/rcsl/")
                                        : post.bannerImage
                                }
                                alt={title}
                                className="w-full h-full object-cover"
                            />
                        </div>
                    )}

                    {/* Rich HTML Content formatted via .blog-content */}
                    <article
                        className="blog-content w-full"
                        dangerouslySetInnerHTML={{ __html: content }}
                    />

                    {/* Call to Action Box (if present) */}
                    {post.ctaLink && (
                        <div className="mt-[3.5rem] flex flex-col md:flex-row items-center justify-between gap-[1.5rem] rounded-[1rem] border border-[#D9D9D9] p-[2rem]">
                            <div>
                                <h3 className="text-[1.375rem] font-bold text-black mb-[0.375rem]">
                                    Ready to Hit the Road?
                                </h3>
                                <p className="text-[#6B6B6B] text-[0.9375rem]">
                                    Choose from our fleet of pristine cars and enjoy 24/7 roadside assistance across Sri Lanka.
                                </p>
                            </div>
                            <Link href={post.ctaLink}>
                                <Button variant="primary">
                                    {ctaText}
                                </Button>
                            </Link>
                        </div>
                    )}

                    {/* Read More Section (Other Blog Posts - Limit 2) */}
                    {otherBlogs.length > 0 && (
                        <div className="mt-[4.5rem] pt-[3rem] border-t border-[#E6E1E8] flex flex-col gap-[2rem] w-full">
                            <div className="flex flex-row justify-between items-center w-full">
                                <h2 className="text-[1.75rem] font-bold text-black tracking-tight">
                                    {locale === "ru"
                                        ? "Читайте также"
                                        : locale === "fr"
                                            ? "À lire aussi"
                                            : locale === "de"
                                                ? "Weiterlesen"
                                                : locale === "tr"
                                                    ? "Daha Fazlası"
                                                    : locale === "zh"
                                                        ? "阅读更多"
                                                        : locale === "hi"
                                                            ? "और पढ़ें"
                                                            : locale === "ja"
                                                                ? "おすすめ記事"
                                                                : locale === "it"
                                                                    ? "Leggi di più"
                                                                    : locale === "pl"
                                                                        ? "Czytaj więcej"
                                                                        : "Read More"}
                                </h2>
                                <Link
                                    href={`/${locale}/blogs`}
                                    className="text-[0.9375rem] font-medium text-[#601B59] hover:underline"
                                >
                                    {locale === "ru"
                                        ? "Все статьи →"
                                        : locale === "fr"
                                            ? "Tous les articles →"
                                            : locale === "de"
                                                ? "Alle Artikel anzeigen →"
                                                : locale === "tr"
                                                    ? "Tüm makaleleri gör →"
                                                    : locale === "zh"
                                                        ? "查看所有文章 →"
                                                        : locale === "hi"
                                                            ? "सभी लेख देखें →"
                                                            : locale === "ja"
                                                                ? "すべての記事を見る →"
                                                                : locale === "it"
                                                                        ? "Tutti gli articoli →"
                                                                        : locale === "pl"
                                                                            ? "Zobacz wszystkie artykuły →"
                                                                            : "View all articles →"}
                                </Link>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-[1.875rem] gap-y-[2.5rem] w-full">
                                {otherBlogs.map((other) => {
                                    const otherTitle =
                                        other.blogTitle?.[loc] || other.blogTitle?.en || "";
                                    const otherShortDesc =
                                        other.blogShortDescription?.[loc] ||
                                        other.blogShortDescription?.en ||
                                        "";

                                    return (
                                        <BlogCard
                                            key={other.id}
                                            title={otherTitle}
                                            shortDescription={otherShortDesc}
                                            bannerImage={other.bannerImage}
                                            slug={other.blogSlug}
                                            locale={locale}
                                            category={other.category}
                                            createdAt={other.createdAt}
                                        />
                                    );
                                })}
                            </div>
                        </div>
                    )}
                </div>
            </main>

            <Footer />
        </>
    );
}
