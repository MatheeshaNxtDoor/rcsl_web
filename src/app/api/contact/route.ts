import * as React from "react";
import { NextRequest, NextResponse } from "next/server";

import { db } from "@/db/index";
import { contactSubmissions } from "@/db/schema";
import AdminContactNotification from "@/components/email-templates/AdminContactNotification";
import { getBaseUrl, sendAdminNotification } from "@/lib/email/admin-notifications";

// POST — stores a "Send us a message" contact form submission.
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        const fullName = String(body.fullName ?? "").trim();
        const email = String(body.email ?? "").trim();
        const bookingReference = String(body.bookingReference ?? "").trim();
        const subject = String(body.subject ?? "").trim();
        const message = String(body.message ?? "").trim();

        if (!fullName || !email || !subject || !message) {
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
            .insert(contactSubmissions)
            .values({
                fullName,
                email,
                bookingReference: bookingReference || null,
                subject,
                message,
            })
            .returning();

        // Notify admins via email
        const baseUrl = getBaseUrl(request.nextUrl.origin);
        await sendAdminNotification({
            subject: `New Contact Form Submission: ${subject} (${fullName})`,
            react: React.createElement(AdminContactNotification, {
                fullName,
                email,
                subject,
                message,
                bookingReference: bookingReference || null,
                adminUrl: `${baseUrl}/en/admin/contacts`,
            }),
        });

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
