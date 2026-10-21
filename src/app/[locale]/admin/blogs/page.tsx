import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { blogs } from "@/db/schema";
import BlogsManager, { BlogItem } from "@/components/sections/Admin/BlogsManager";

export const metadata: Metadata = {
    title: "Blogs Management",
};

export default async function AdminBlogsPage() {
    const rawBlogs = await db
        .select()
        .from(blogs)
        .orderBy(desc(blogs.createdAt));

    const initialBlogs: BlogItem[] = rawBlogs.map((item) => ({
        id: item.id,
        blogTitle: item.blogTitle,
        blogDescription: item.blogDescription,
        blogSlug: item.blogSlug,
        blogShortDescription: item.blogShortDescription,
        category: item.category,
        hidden: item.hidden,
        scheduledFor: item.scheduledFor,
        bannerImage: item.bannerImage,
        ctaLink: item.ctaLink,
        ctaButtonText: item.ctaButtonText,
        updatedAt: item.updatedAt,
        createdAt: item.createdAt,
    }));

    return (
        <div className="flex flex-col gap-[1.875rem]">
            <div>
                <h1 className="text-[1.75rem] font-semibold text-[#1A1A1A]">
                    Blogs Management
                </h1>
                <p className="text-[0.9375rem] text-[#7A7A7A]">
                    Draft, translate, schedule, and publish travel stories, vehicle guidelines, and articles.
                </p>
            </div>

            <BlogsManager initialBlogs={initialBlogs} />
        </div>
    );
}
