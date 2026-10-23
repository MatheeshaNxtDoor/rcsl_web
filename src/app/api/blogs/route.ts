import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { blogs, type LocalizedText } from "@/db/schema";

function slugify(text: string): string {
    return text
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
}

function normalizeLocalized(
    input: unknown,
    fallbackText = ""
): LocalizedText {
    if (typeof input === "string") {
        const val = input.trim() || fallbackText;
        return { en: val, fr: val, ru: val };
    }

    if (input && typeof input === "object") {
        const obj = input as Record<string, unknown>;
        const en = String(obj.en || fallbackText).trim();
        const fr = String(obj.fr || en || fallbackText).trim();
        const ru = String(obj.ru || en || fallbackText).trim();
        return { en, fr, ru };
    }

    return { en: fallbackText, fr: fallbackText, ru: fallbackText };
}

// GET: Provides agent/Manus schema guidance and local banner image suggestions
export async function GET(req: NextRequest) {
    const authHeader = req.headers.get("authorization") || "";
    const apiKeyHeader = req.headers.get("x-api-key") || "";
    const token =
        authHeader.replace(/^Bearer\s+/i, "").trim() || apiKeyHeader.trim();
    const secret = process.env.BLOG_API_SECRET;

    if (secret && token !== secret) {
        return NextResponse.json(
            { error: "Unauthorized: Invalid or missing API key." },
            { status: 401 }
        );
    }

    const recentBlogs = await db
        .select({
            id: blogs.id,
            slug: blogs.blogSlug,
            titleEn: blogs.blogTitle,
            category: blogs.category,
            createdAt: blogs.createdAt,
        })
        .from(blogs)
        .orderBy(desc(blogs.createdAt))
        .limit(5);

    return NextResponse.json({
        service: "RCSL Blog Publishing API for AI Agents (Manus / Custom)",
        version: "1.0",
        authentication: "Bearer token in Authorization header or x-api-key header",
        defaultBannerImages: [
            "/images/offers/island-explorer.jpg",
            "/images/offers/weekend-gateway.jpg",
            "/images/offers/weekly-rental.jpg",
            "/images/offers/airport-offer.jpg",
        ],
        categories: [
            "Travel Guide",
            "Driving Tips",
            "Fleet Tips",
            "Airport Guide",
            "Island Explorer",
        ],
        recentBlogs,
    });
}

// POST: Creates and publishes a multilingual blog post
export async function POST(req: NextRequest) {
    try {
        const authHeader = req.headers.get("authorization") || "";
        const apiKeyHeader = req.headers.get("x-api-key") || "";
        const token =
            authHeader.replace(/^Bearer\s+/i, "").trim() || apiKeyHeader.trim();
        const secret = process.env.BLOG_API_SECRET;

        if (!secret) {
            return NextResponse.json(
                { error: "Server misconfiguration: BLOG_API_SECRET not set in environment." },
                { status: 500 }
            );
        }

        if (token !== secret) {
            return NextResponse.json(
                { error: "Unauthorized: Invalid or missing API key. Provide 'Authorization: Bearer <BLOG_API_SECRET>' or 'x-api-key'." },
                { status: 401 }
            );
        }

        const body = await req.json();

        // 1. Title
        const blogTitle = normalizeLocalized(body.title || body.blogTitle);
        if (!blogTitle.en) {
            return NextResponse.json(
                { error: "Missing required field: title (must contain at least English text)." },
                { status: 400 }
            );
        }

        // 2. Full Body Description (HTML)
        const blogDescription = normalizeLocalized(body.description || body.blogDescription);
        if (!blogDescription.en) {
            return NextResponse.json(
                { error: "Missing required field: description (HTML formatted article body)." },
                { status: 400 }
            );
        }

        // 3. Short Description
        const blogShortDescription = normalizeLocalized(
            body.shortDescription || body.blogShortDescription,
            blogTitle.en
        );

        // 4. Slug
        let baseSlug = body.slug || body.blogSlug || "";
        if (!baseSlug) {
            baseSlug = slugify(blogTitle.en);
        } else {
            baseSlug = slugify(String(baseSlug));
        }

        if (!baseSlug) {
            baseSlug = `article-${Date.now()}`;
        }

        // Ensure slug uniqueness
        let finalSlug = baseSlug;
        const existing = await db
            .select({ id: blogs.id })
            .from(blogs)
            .where(eq(blogs.blogSlug, finalSlug))
            .limit(1);

        if (existing.length > 0) {
            finalSlug = `${baseSlug}-${Math.random().toString(36).substring(2, 6)}`;
        }

        // 5. Optional metadata
        const category = body.category ? String(body.category).trim() : "Travel Guide";
        const bannerImage = body.bannerImage
            ? String(body.bannerImage).trim()
            : "/images/offers/island-explorer.jpg";
        const ctaLink = body.ctaLink ? String(body.ctaLink).trim() : "/reserve";
        const hidden = Boolean(body.hidden ?? false);

        const ctaButtonText = normalizeLocalized(body.ctaButtonText, "Book Now");

        // 6. Database Insertion
        const [inserted] = await db
            .insert(blogs)
            .values({
                blogTitle,
                blogShortDescription,
                blogDescription,
                blogSlug: finalSlug,
                category,
                bannerImage,
                ctaLink,
                ctaButtonText,
                hidden,
            })
            .returning();

        // 7. On-demand revalidation
        try {
            revalidatePath("/[locale]", "page");
            revalidatePath("/[locale]/blogs/[slug]", "page");
            revalidatePath("/[locale]/admin/blogs", "page");
        } catch (e) {
            // Background revalidation error ignored
        }

        return NextResponse.json(
            {
                success: true,
                id: inserted.id,
                slug: finalSlug,
                urls: {
                    en: `/en/blogs/${finalSlug}`,
                    fr: `/fr/blogs/${finalSlug}`,
                    ru: `/ru/blogs/${finalSlug}`,
                },
                message: "Blog post published successfully!",
            },
            { status: 201 }
        );
    } catch (error: any) {
        console.error("API /api/blogs creation failed:", error);
        return NextResponse.json(
            { error: "Internal Server Error", details: error?.message || String(error) },
            { status: 500 }
        );
    }
}
