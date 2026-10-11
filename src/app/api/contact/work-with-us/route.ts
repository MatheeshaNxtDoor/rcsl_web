import { NextRequest, NextResponse } from "next/server";

import { db } from "@/db/index";
import { workWithUsSubmissions } from "@/db/schema";

// POST — stores a "Send us a message" contact form submission.
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        const fullName = String(body.fullName ?? "").trim();
        const email = String(body.email ?? "").trim();
        const phone = String(body.phone ?? "").trim();
        const companyName = String(body.companyName ?? "").trim();
        const companyType = String(body.companyType ?? "").trim();
        const website = String(body.website ?? "").trim();
        const message = String(body.message ?? "").trim();

        if (!fullName || !email || !companyType || !message) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 }
            );
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return NextResponse.json(
                { error: "Invalid email address" },
                { status: 400 }
            );
        }

        const [submission] = await db
            .insert(workWithUsSubmissions)
            .values({
                fullName,
                email,
                phone : phone || null,
                companyName: companyName || null,
                companyType,
                website : website || null,
                message,
            })
            .returning();

        return NextResponse.json(
            {
                success: true,
                id: submission.id,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Contact submission failed:", error);

        return NextResponse.json(
            {
                success: false,
                error: "Request Failed",
            },
            { status: 500 }
        );
    }
}
