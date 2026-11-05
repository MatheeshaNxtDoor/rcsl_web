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
        return {
            en: val,
            fr: val,
            ru: val,
            de: val,
            tr: val,
            zh: val,
            hi: val,
            ja: val,
            it: val,
            pl: val,
        };
    }

    if (input && typeof input === "object") {
        const obj = input as Record<string, unknown>;
        const en = String(obj.en || fallbackText).trim();
        const result: LocalizedText = { en };

        const recognized = ["fr", "ru", "de", "tr", "zh", "hi", "ja", "it", "pl"] as const;
        for (const loc of recognized) {
            if (obj[loc] !== undefined && String(obj[loc]).trim() !== "") {
                result[loc] = String(obj[loc]).trim();
            } else if (fallbackText) {
                result[loc] = fallbackText;
            }
        }

        for (const [k, v] of Object.entries(obj)) {
            if (v !== undefined && v !== null && String(v).trim() !== "" && result[k] === undefined) {
                result[k] = String(v).trim();
            }
        }

        return result;
    }

    return { en: fallbackText };
}

function mergeLocalized(
    input: unknown,
    existing: LocalizedText
): LocalizedText {
    if (!input) return existing;
    if (typeof input === "string") {
        const val = input.trim() || existing.en;
        return { ...existing, en: val };
    }
    if (typeof input === "object") {
        const obj = input as Record<string, unknown>;
        const result: LocalizedText = { ...existing };
        for (const [key, val] of Object.entries(obj)) {
            if (val !== undefined && val !== null) {
                result[key] = String(val).trim();
            }
        }
        return result;
    }
    return existing;
}

function verifyAuth(req: NextRequest): boolean {
    const authHeader = req.headers.get("authorization") || "";
    const apiKeyHeader = req.headers.get("x-api-key") || "";
    const token =
        authHeader.replace(/^Bearer\s+/i, "").trim() || apiKeyHeader.trim();
    const secret = process.env.BLOG_API_SECRET;

    return Boolean(secret && token === secret);
}

// GET: Provides agent/Manus schema guidance and recent blogs list
export async function GET(req: NextRequest) {
    if (!verifyAuth(req)) {
        return NextResponse.json(
            { error: "Unauthorized: Invalid or missing API key." },
            { status: 401 }
        );
    }

    const recentBlogs = await db
        .select({
            id: blogs.id,
            slug: blogs.blogSlug,
            title: blogs.blogTitle,
            category: blogs.category,
            createdAt: blogs.createdAt,
            updatedAt: blogs.updatedAt,
        })
        .from(blogs)
        .orderBy(desc(blogs.createdAt))
        .limit(10);

    return NextResponse.json({
        service: "RCSL Blog Management API for AI Agents (Manus / Custom)",
        version: "2.0",
        authentication: "Bearer token in Authorization header or x-api-key header",
        endpoints: {
            create: "POST /api/blogs",
            update: "PUT /api/blogs (specify 'slug' or 'id')",
            delete: "DELETE /api/blogs (specify 'slug' or 'id')",
        },
        supportedLanguages: ["en", "fr", "ru", "de", "tr", "zh", "hi", "ja", "it", "pl"],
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

// POST: Creates and publishes a new multilingual blog post
export async function POST(req: NextRequest) {
    try {
        if (!verifyAuth(req)) {
            return NextResponse.json(
                { error: "Unauthorized: Invalid or missing API key." },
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
            revalidatePath("/[locale]/blogs", "page");
            revalidatePath("/[locale]/blogs/[slug]", "page");
            revalidatePath("/[locale]/admin/blogs", "page");
        } catch (e) {
            // Ignore background revalidation errors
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
                    de: `/de/blogs/${finalSlug}`,
                    tr: `/tr/blogs/${finalSlug}`,
                    zh: `/zh/blogs/${finalSlug}`,
                    hi: `/hi/blogs/${finalSlug}`,
                    ja: `/ja/blogs/${finalSlug}`,
                    it: `/it/blogs/${finalSlug}`,
                    pl: `/pl/blogs/${finalSlug}`,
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

// PUT / PATCH: Edits an existing blog post (identify by 'slug' or 'id')
export async function PUT(req: NextRequest) {
    try {
        if (!verifyAuth(req)) {
            return NextResponse.json(
                { error: "Unauthorized: Invalid or missing API key." },
                { status: 401 }
            );
        }

        const body = await req.json();
        const searchSlug = body.slug || body.blogSlug || "";
        const searchId = body.id || "";

        if (!searchSlug && !searchId) {
            return NextResponse.json(
                { error: "Missing required identifier: provide 'slug' or 'id' of the article to edit." },
                { status: 400 }
            );
        }

        // Find existing post
        const query = searchId
            ? eq(blogs.id, searchId)
            : eq(blogs.blogSlug, String(searchSlug));

        const [existing] = await db.select().from(blogs).where(query).limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: `Blog post not found matching ${searchId ? `id '${searchId}'` : `slug '${searchSlug}'`}.` },
                { status: 404 }
            );
        }

        // Compute updated values
        const updatedTitle = mergeLocalized(body.title || body.blogTitle, existing.blogTitle);
        const updatedShortDesc = mergeLocalized(
            body.shortDescription || body.blogShortDescription,
            existing.blogShortDescription
        );
        const updatedDesc = mergeLocalized(
            body.description || body.blogDescription,
            existing.blogDescription
        );
        const updatedCtaText = mergeLocalized(body.ctaButtonText, existing.ctaButtonText);

        let finalSlug = existing.blogSlug;
        if (body.newSlug) {
            const cleanNewSlug = slugify(String(body.newSlug));
            if (cleanNewSlug && cleanNewSlug !== existing.blogSlug) {
                const [conflict] = await db
                    .select({ id: blogs.id })
                    .from(blogs)
                    .where(eq(blogs.blogSlug, cleanNewSlug))
                    .limit(1);

                if (conflict && conflict.id !== existing.id) {
                    return NextResponse.json(
                        { error: `Cannot update slug: '${cleanNewSlug}' is already taken by another article.` },
                        { status: 400 }
                    );
                }
                finalSlug = cleanNewSlug;
            }
        }

        const updatedCategory =
            body.category !== undefined ? String(body.category).trim() : existing.category;
        const updatedBanner =
            body.bannerImage !== undefined ? String(body.bannerImage).trim() : existing.bannerImage;
        const updatedCtaLink =
            body.ctaLink !== undefined ? String(body.ctaLink).trim() : existing.ctaLink;
        const updatedHidden =
            body.hidden !== undefined ? Boolean(body.hidden) : existing.hidden;

        // Perform Update
        await db
            .update(blogs)
            .set({
                blogTitle: updatedTitle,
                blogShortDescription: updatedShortDesc,
                blogDescription: updatedDesc,
                blogSlug: finalSlug,
                category: updatedCategory,
                bannerImage: updatedBanner,
                ctaLink: updatedCtaLink,
                ctaButtonText: updatedCtaText,
                hidden: updatedHidden,
                updatedAt: new Date(),
            })
            .where(eq(blogs.id, existing.id));

        // Revalidate paths
        try {
            revalidatePath("/[locale]", "page");
            revalidatePath("/[locale]/blogs", "page");
            revalidatePath(`/[locale]/blogs/${existing.blogSlug}`, "page");
            if (finalSlug !== existing.blogSlug) {
                revalidatePath(`/[locale]/blogs/${finalSlug}`, "page");
            }
            revalidatePath("/[locale]/admin/blogs", "page");
        } catch (e) {
            // Ignore background revalidation errors
        }

        return NextResponse.json({
            success: true,
            id: existing.id,
            slug: finalSlug,
            urls: {
                en: `/en/blogs/${finalSlug}`,
                fr: `/fr/blogs/${finalSlug}`,
                ru: `/ru/blogs/${finalSlug}`,
                de: `/de/blogs/${finalSlug}`,
                tr: `/tr/blogs/${finalSlug}`,
                zh: `/zh/blogs/${finalSlug}`,
                hi: `/hi/blogs/${finalSlug}`,
                ja: `/ja/blogs/${finalSlug}`,
                it: `/it/blogs/${finalSlug}`,
                pl: `/pl/blogs/${finalSlug}`,
            },
            message: `Blog post '${finalSlug}' updated successfully!`,
        });
    } catch (error: any) {
        console.error("API /api/blogs update failed:", error);
        return NextResponse.json(
            { error: "Internal Server Error", details: error?.message || String(error) },
            { status: 500 }
        );
    }
}

// DELETE: Removes a blog post (identify by query param '?slug=...' or '?id=...', or in JSON body)
export async function DELETE(req: NextRequest) {
    try {
        if (!verifyAuth(req)) {
            return NextResponse.json(
                { error: "Unauthorized: Invalid or missing API key." },
                { status: 401 }
            );
        }

        let searchSlug = req.nextUrl.searchParams.get("slug") || "";
        let searchId = req.nextUrl.searchParams.get("id") || "";

        // If not in query params, inspect body
        if (!searchSlug && !searchId) {
            try {
                const body = await req.json();
                searchSlug = body.slug || body.blogSlug || "";
                searchId = body.id || "";
            } catch (e) {
                // Body empty or not JSON
            }
        }

        if (!searchSlug && !searchId) {
            return NextResponse.json(
                { error: "Missing required identifier: provide 'slug' or 'id' via query param or JSON body." },
                { status: 400 }
            );
        }

        const query = searchId
            ? eq(blogs.id, searchId)
            : eq(blogs.blogSlug, String(searchSlug));

        const [existing] = await db.select().from(blogs).where(query).limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: `Blog post not found matching ${searchId ? `id '${searchId}'` : `slug '${searchSlug}'`}.` },
                { status: 404 }
            );
        }

        await db.delete(blogs).where(eq(blogs.id, existing.id));

        // Revalidate paths
        try {
            revalidatePath("/[locale]", "page");
            revalidatePath("/[locale]/blogs", "page");
            revalidatePath(`/[locale]/blogs/${existing.blogSlug}`, "page");
            revalidatePath("/[locale]/admin/blogs", "page");
        } catch (e) {
            // Ignore background revalidation errors
        }

        return NextResponse.json({
            success: true,
            id: existing.id,
            slug: existing.blogSlug,
            message: `Blog post '${existing.blogSlug}' deleted successfully.`,
        });
    } catch (error: any) {
        console.error("API /api/blogs deletion failed:", error);
        return NextResponse.json(
            { error: "Internal Server Error", details: error?.message || String(error) },
            { status: 500 }
        );
    }
}
