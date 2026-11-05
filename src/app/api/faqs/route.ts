import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { asc, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/db";
import { faqs, type LocalizedText } from "@/db/schema";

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
    const secret = process.env.FAQS_API_SECRET || process.env.BLOG_API_SECRET;

    return Boolean(secret && token === secret);
}

function revalidateFaqPaths() {
    try {
        revalidatePath("/[locale]", "page");
        revalidatePath("/[locale]/about", "page");
        revalidatePath("/[locale]/business", "page");
        revalidatePath("/[locale]/admin/faqs", "page");
        revalidatePath("/[locale]/admin", "layout");
    } catch {
        // Ignore background revalidation errors
    }
}

// GET: Lists FAQs and provides schema information for Manus / AI agents
export async function GET(req: NextRequest) {
    if (!verifyAuth(req)) {
        return NextResponse.json(
            { error: "Unauthorized: Invalid or missing API key." },
            { status: 401 }
        );
    }

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search")?.toLowerCase().trim();

    let allFaqs = await db
        .select()
        .from(faqs)
        .orderBy(asc(faqs.createdAt));

    if (search) {
        allFaqs = allFaqs.filter((faq) => {
            const titleEn = faq.faqTitle?.en?.toLowerCase() || "";
            const descEn = faq.faqDescription?.en?.toLowerCase() || "";
            return titleEn.includes(search) || descEn.includes(search);
        });
    }

    return NextResponse.json({
        service: "RCSL FAQs Management API for AI Agents (Manus / Custom)",
        version: "1.0",
        authentication: "Bearer token in Authorization header or x-api-key header",
        endpoints: {
            create: "POST /api/faqs",
            update: "PUT /api/faqs (specify 'id' or match 'question')",
            delete: "DELETE /api/faqs (specify 'id' via query param ?id=... or JSON body)",
            list: "GET /api/faqs",
        },
        supportedLanguages: ["en", "fr", "ru", "de", "tr", "zh", "hi", "ja", "it", "pl"],
        totalFaqs: allFaqs.length,
        faqs: allFaqs.map((f) => ({
            id: f.id,
            question: f.faqTitle,
            answer: f.faqDescription,
            createdAt: f.createdAt,
        })),
    });
}

// POST: Creates a new FAQ
export async function POST(req: NextRequest) {
    try {
        if (!verifyAuth(req)) {
            return NextResponse.json(
                { error: "Unauthorized: Invalid or missing API key." },
                { status: 401 }
            );
        }

        const body = await req.json();

        // Accept 'question' or 'faqTitle' or 'title'
        const rawQuestion = body.question ?? body.faqTitle ?? body.title;
        const faqTitle = normalizeLocalized(rawQuestion);

        if (!faqTitle.en) {
            return NextResponse.json(
                { error: "Missing required field: question / faqTitle (must contain at least English text)." },
                { status: 400 }
            );
        }

        // Accept 'answer' or 'faqDescription' or 'description'
        const rawAnswer = body.answer ?? body.faqDescription ?? body.description;
        const faqDescription = normalizeLocalized(rawAnswer);

        if (!faqDescription.en) {
            return NextResponse.json(
                { error: "Missing required field: answer / faqDescription (must contain at least English text)." },
                { status: 400 }
            );
        }

        const [inserted] = await db
            .insert(faqs)
            .values({
                faqTitle,
                faqDescription,
            })
            .returning();

        revalidateFaqPaths();

        return NextResponse.json(
            {
                success: true,
                id: inserted.id,
                faq: {
                    id: inserted.id,
                    question: inserted.faqTitle,
                    answer: inserted.faqDescription,
                    createdAt: inserted.createdAt,
                },
                message: "FAQ created successfully!",
            },
            { status: 201 }
        );
    } catch (error: any) {
        console.error("API /api/faqs creation failed:", error);
        return NextResponse.json(
            { error: "Internal Server Error", details: error?.message || String(error) },
            { status: 500 }
        );
    }
}

// PUT / PATCH: Updates an existing FAQ
export async function PUT(req: NextRequest) {
    try {
        if (!verifyAuth(req)) {
            return NextResponse.json(
                { error: "Unauthorized: Invalid or missing API key." },
                { status: 401 }
            );
        }

        const body = await req.json();
        const searchParams = new URL(req.url).searchParams;
        const searchId = (body.id || searchParams.get("id") || "").trim();

        let existing = null;

        if (searchId) {
            const [found] = await db
                .select()
                .from(faqs)
                .where(eq(faqs.id, searchId))
                .limit(1);
            existing = found;
        } else {
            // If id is not provided, try to find by matching English question
            const matchQuery = String(
                body.matchQuestion ||
                body.question?.en ||
                body.title?.en ||
                body.faqTitle?.en ||
                (typeof body.question === "string" ? body.question : "")
            ).trim().toLowerCase();

            if (matchQuery) {
                const all = await db.select().from(faqs);
                existing = all.find(
                    (f) => (f.faqTitle?.en || "").trim().toLowerCase() === matchQuery
                );
            }
        }

        if (!existing) {
            return NextResponse.json(
                {
                    error: `FAQ not found. Please provide a valid 'id' or matchable English question.`,
                },
                { status: 404 }
            );
        }

        // Merge question
        const rawQuestion = body.question ?? body.faqTitle ?? body.title;
        const updatedTitle = rawQuestion
            ? mergeLocalized(rawQuestion, existing.faqTitle)
            : existing.faqTitle;

        // Merge answer
        const rawAnswer = body.answer ?? body.faqDescription ?? body.description;
        const updatedDescription = rawAnswer
            ? mergeLocalized(rawAnswer, existing.faqDescription)
            : existing.faqDescription;

        const [updated] = await db
            .update(faqs)
            .set({
                faqTitle: updatedTitle,
                faqDescription: updatedDescription,
            })
            .where(eq(faqs.id, existing.id))
            .returning();

        revalidateFaqPaths();

        return NextResponse.json({
            success: true,
            id: updated.id,
            faq: {
                id: updated.id,
                question: updated.faqTitle,
                answer: updated.faqDescription,
                createdAt: updated.createdAt,
            },
            message: "FAQ updated successfully!",
        });
    } catch (error: any) {
        console.error("API /api/faqs update failed:", error);
        return NextResponse.json(
            { error: "Internal Server Error", details: error?.message || String(error) },
            { status: 500 }
        );
    }
}

// DELETE: Removes an existing FAQ
export async function DELETE(req: NextRequest) {
    try {
        if (!verifyAuth(req)) {
            return NextResponse.json(
                { error: "Unauthorized: Invalid or missing API key." },
                { status: 401 }
            );
        }

        const { searchParams } = new URL(req.url);
        let searchId = (searchParams.get("id") || "").trim();

        // Also check if id was passed in JSON body
        if (!searchId) {
            try {
                const body = await req.json();
                searchId = String(body.id || "").trim();
            } catch {
                // Body might be empty when using query param
            }
        }

        if (!searchId) {
            return NextResponse.json(
                { error: "Missing required identifier: provide 'id' via query param ?id=... or in JSON body." },
                { status: 400 }
            );
        }

        const [existing] = await db
            .select()
            .from(faqs)
            .where(eq(faqs.id, searchId))
            .limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: `FAQ not found with id '${searchId}'.` },
                { status: 404 }
            );
        }

        await db.delete(faqs).where(eq(faqs.id, existing.id));

        revalidateFaqPaths();

        return NextResponse.json({
            success: true,
            id: existing.id,
            questionEn: existing.faqTitle?.en || "",
            message: `FAQ '${existing.faqTitle?.en || existing.id}' deleted successfully.`,
        });
    } catch (error: any) {
        console.error("API /api/faqs deletion failed:", error);
        return NextResponse.json(
            { error: "Internal Server Error", details: error?.message || String(error) },
            { status: 500 }
        );
    }
}
