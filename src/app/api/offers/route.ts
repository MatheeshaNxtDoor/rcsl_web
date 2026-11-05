import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { offers, type LocalizedText } from "@/db/schema";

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
    const secret = process.env.OFFERS_API_SECRET || process.env.BLOG_API_SECRET;

    return Boolean(secret && token === secret);
}

// GET: Lists active offers and provides schema information for Manus / AI agents
export async function GET(req: NextRequest) {
    if (!verifyAuth(req)) {
        return NextResponse.json(
            { error: "Unauthorized: Invalid or missing API key." },
            { status: 401 }
        );
    }

    const allOffers = await db
        .select()
        .from(offers)
        .orderBy(asc(offers.order), desc(offers.createdAt));

    return NextResponse.json({
        service: "RCSL Offers Management API for AI Agents (Manus / Custom)",
        version: "1.0",
        authentication: "Bearer token in Authorization header or x-api-key header",
        endpoints: {
            create: "POST /api/offers",
            update: "PUT /api/offers (specify 'id' or 'order')",
            delete: "DELETE /api/offers (specify 'id' or 'order')",
        },
        supportedLanguages: ["en", "fr", "ru", "de", "tr", "zh", "hi", "ja", "it", "pl"],
        bannerImageOptions: [
            "/images/offers/airport-offer.jpg",
            "/images/offers/weekly-rental.jpg",
            "/images/offers/island-explorer.jpg",
            "/images/offers/weekend-gateway.jpg",
        ],
        totalOffers: allOffers.length,
        offers: allOffers,
    });
}

// POST: Creates a new promotional offer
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
        const offerTitle = normalizeLocalized(body.title || body.offerTitle);
        if (!offerTitle.en) {
            return NextResponse.json(
                { error: "Missing required field: title (must contain at least English text)." },
                { status: 400 }
            );
        }

        // 2. Eyebrow Tag (e.g. "Free airport pickup", "Upto 50% Off")
        const offerEyebrowTag = normalizeLocalized(
            body.eyebrowTag || body.offerEyebrowTag || body.tag,
            "Special Offer"
        );

        // 3. Descriptions
        const offerDescription = normalizeLocalized(
            body.description || body.offerDescription,
            offerTitle.en
        );
        const offerShortDescription = normalizeLocalized(
            body.shortDescription || body.offerShortDescription,
            offerDescription.en
        );

        // 4. Order (Numeric, Unique)
        let orderVal = body.order;
        if (orderVal === undefined || orderVal === null || String(orderVal).trim() === "") {
            // Find highest order + 1
            const existingOffers = await db.select({ order: offers.order }).from(offers);
            const maxOrder = existingOffers.reduce((max, item) => {
                const num = parseFloat(item.order);
                return !isNaN(num) && num > max ? num : max;
            }, 0);
            orderVal = String(maxOrder + 1);
        } else {
            orderVal = String(orderVal).trim();
        }

        // Check order uniqueness
        const [existingOrder] = await db
            .select({ id: offers.id })
            .from(offers)
            .where(eq(offers.order, orderVal))
            .limit(1);

        if (existingOrder) {
            // If order collision, auto bump
            const all = await db.select({ order: offers.order }).from(offers);
            const maxOrder = all.reduce((max, item) => {
                const num = parseFloat(item.order);
                return !isNaN(num) && num > max ? num : max;
            }, 0);
            orderVal = String(maxOrder + 1);
        }

        // 5. Metadata
        const bannerImage = body.bannerImage
            ? String(body.bannerImage).trim()
            : "/images/offers/airport-offer.jpg";
        const externalLink = body.externalLink ? String(body.externalLink).trim() : "/reserve";
        const offerValue = body.offerValue ? String(body.offerValue).trim() : null;
        const featured = Boolean(body.featured ?? (orderVal === "1"));
        const startDate = body.startDate ? new Date(body.startDate) : new Date();
        const endDate = body.endDate ? new Date(body.endDate) : null;

        // 6. Insert into database
        const [inserted] = await db
            .insert(offers)
            .values({
                offerTitle,
                offerDescription,
                offerShortDescription,
                offerEyebrowTag,
                offerValue,
                bannerImage,
                externalLink,
                featured,
                order: orderVal,
                startDate,
                endDate,
            })
            .returning();

        // 7. On-demand cache revalidation
        try {
            revalidatePath("/[locale]", "page");
            revalidatePath("/[locale]/admin/offers", "page");
        } catch (e) {
            // Ignore background revalidation error
        }

        return NextResponse.json(
            {
                success: true,
                id: inserted.id,
                order: inserted.order,
                offer: inserted,
                message: "Offer created successfully!",
            },
            { status: 201 }
        );
    } catch (error: any) {
        console.error("API /api/offers creation failed:", error);
        return NextResponse.json(
            { error: "Internal Server Error", details: error?.message || String(error) },
            { status: 500 }
        );
    }
}

// PUT / PATCH: Updates an existing offer (specify by 'id' or 'order')
export async function PUT(req: NextRequest) {
    try {
        if (!verifyAuth(req)) {
            return NextResponse.json(
                { error: "Unauthorized: Invalid or missing API key." },
                { status: 401 }
            );
        }

        const body = await req.json();
        const searchId = body.id || "";
        const searchOrder = body.order !== undefined ? String(body.order).trim() : "";

        if (!searchId && !searchOrder) {
            return NextResponse.json(
                { error: "Missing required identifier: provide 'id' or 'order' of the offer to edit." },
                { status: 400 }
            );
        }

        const query = searchId
            ? eq(offers.id, searchId)
            : eq(offers.order, searchOrder);

        const [existing] = await db.select().from(offers).where(query).limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: `Offer not found matching ${searchId ? `id '${searchId}'` : `order '${searchOrder}'`}.` },
                { status: 404 }
            );
        }

        // Merge fields
        const updatedTitle = mergeLocalized(body.title || body.offerTitle, existing.offerTitle);
        const updatedDesc = mergeLocalized(body.description || body.offerDescription, existing.offerDescription);
        const updatedShortDesc = mergeLocalized(
            body.shortDescription || body.offerShortDescription,
            existing.offerShortDescription
        );
        const updatedEyebrow = mergeLocalized(
            body.eyebrowTag || body.offerEyebrowTag || body.tag,
            existing.offerEyebrowTag
        );

        let finalOrder = existing.order;
        if (body.newOrder !== undefined && String(body.newOrder).trim() !== "") {
            const cleanNewOrder = String(body.newOrder).trim();
            if (cleanNewOrder !== existing.order) {
                const [conflict] = await db
                    .select({ id: offers.id })
                    .from(offers)
                    .where(eq(offers.order, cleanNewOrder))
                    .limit(1);

                if (conflict && conflict.id !== existing.id) {
                    return NextResponse.json(
                        { error: `Cannot update order: order '${cleanNewOrder}' is already assigned to another offer.` },
                        { status: 400 }
                    );
                }
                finalOrder = cleanNewOrder;
            }
        }

        const updatedBanner =
            body.bannerImage !== undefined ? String(body.bannerImage).trim() : existing.bannerImage;
        const updatedLink =
            body.externalLink !== undefined ? String(body.externalLink).trim() : existing.externalLink;
        const updatedValue =
            body.offerValue !== undefined ? String(body.offerValue).trim() : existing.offerValue;
        const updatedFeatured =
            body.featured !== undefined ? Boolean(body.featured) : existing.featured;
        const updatedStartDate = body.startDate ? new Date(body.startDate) : existing.startDate;
        const updatedEndDate = body.endDate !== undefined ? (body.endDate ? new Date(body.endDate) : null) : existing.endDate;

        // Perform update
        const [updated] = await db
            .update(offers)
            .set({
                offerTitle: updatedTitle,
                offerDescription: updatedDesc,
                offerShortDescription: updatedShortDesc,
                offerEyebrowTag: updatedEyebrow,
                offerValue: updatedValue,
                bannerImage: updatedBanner,
                externalLink: updatedLink,
                featured: updatedFeatured,
                order: finalOrder,
                startDate: updatedStartDate,
                endDate: updatedEndDate,
            })
            .where(eq(offers.id, existing.id))
            .returning();

        // Revalidate cache
        try {
            revalidatePath("/[locale]", "page");
            revalidatePath("/[locale]/admin/offers", "page");
        } catch (e) {
            // Ignore background revalidation errors
        }

        return NextResponse.json({
            success: true,
            id: updated.id,
            order: updated.order,
            offer: updated,
            message: "Offer updated successfully!",
        });
    } catch (error: any) {
        console.error("API /api/offers update failed:", error);
        return NextResponse.json(
            { error: "Internal Server Error", details: error?.message || String(error) },
            { status: 500 }
        );
    }
}

// DELETE: Removes an offer (specify via query param '?id=...' or '?order=...', or JSON body)
export async function DELETE(req: NextRequest) {
    try {
        if (!verifyAuth(req)) {
            return NextResponse.json(
                { error: "Unauthorized: Invalid or missing API key." },
                { status: 401 }
            );
        }

        let searchId = req.nextUrl.searchParams.get("id") || "";
        let searchOrder = req.nextUrl.searchParams.get("order") || "";

        if (!searchId && !searchOrder) {
            try {
                const body = await req.json();
                searchId = body.id || "";
                searchOrder = body.order !== undefined ? String(body.order).trim() : "";
            } catch (e) {
                // Body empty or not JSON
            }
        }

        if (!searchId && !searchOrder) {
            return NextResponse.json(
                { error: "Missing required identifier: provide 'id' or 'order' via query param or JSON body." },
                { status: 400 }
            );
        }

        const query = searchId
            ? eq(offers.id, searchId)
            : eq(offers.order, searchOrder);

        const [existing] = await db.select().from(offers).where(query).limit(1);

        if (!existing) {
            return NextResponse.json(
                { error: `Offer not found matching ${searchId ? `id '${searchId}'` : `order '${searchOrder}'`}.` },
                { status: 404 }
            );
        }

        await db.delete(offers).where(eq(offers.id, existing.id));

        // Revalidate cache
        try {
            revalidatePath("/[locale]", "page");
            revalidatePath("/[locale]/admin/offers", "page");
        } catch (e) {
            // Ignore background revalidation error
        }

        return NextResponse.json({
            success: true,
            id: existing.id,
            order: existing.order,
            message: `Offer (order ${existing.order}) deleted successfully.`,
        });
    } catch (error: any) {
        console.error("API /api/offers deletion failed:", error);
        return NextResponse.json(
            { error: "Internal Server Error", details: error?.message || String(error) },
            { status: 500 }
        );
    }
}
